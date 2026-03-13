import { Block } from '../core/block.js';
import { Transaction } from '../core/transaction.js';
import { Blockchain } from '../core/blockchain.js';
import { StateManager } from '../state/stateManager.js';
import { Validator, ValidatorStatus } from './validator.js';
import { Epoch, EPOCH_LENGTH, SLOT_TIME } from './epoch.js';
import { keccak256 } from '../crypto/hash.js';
import { sign } from '../crypto/keys.js';

export const MIN_STAKE = 1000n * 10n ** 18n;  // 1000 tokens in wei
export const BLOCK_REWARD = 2n * 10n ** 18n;  // 2 tokens per block
export const SLASH_PERCENTAGE = 5;

export interface ConsensusConfig {
  minStake: bigint;
  blockReward: bigint;
  slashPercentage: number;
  epochLength: number;
  slotTime: number;
}

const DEFAULT_CONSENSUS_CONFIG: ConsensusConfig = {
  minStake: MIN_STAKE,
  blockReward: BLOCK_REWARD,
  slashPercentage: SLASH_PERCENTAGE,
  epochLength: EPOCH_LENGTH,
  slotTime: SLOT_TIME,
};

/**
 * Proof-of-Stake consensus engine.
 */
export class ProofOfStake {
  private validators: Map<string, Validator> = new Map();
  private epochs: Map<number, Epoch> = new Map();
  private currentEpoch: number = 0;
  private config: ConsensusConfig;
  private doubleSignRecords: Map<string, Set<string>> = new Map(); // slot key -> set of block hashes

  constructor(config: Partial<ConsensusConfig> = {}) {
    this.config = { ...DEFAULT_CONSENSUS_CONFIG, ...config };
  }

  /**
   * Register a new validator.
   */
  addValidator(address: string, publicKey: string, stake: bigint): { success: boolean; error?: string } {
    if (stake < this.config.minStake) {
      return { success: false, error: `Minimum stake is ${this.config.minStake.toString()} wei` };
    }

    const addr = address.toLowerCase();
    if (this.validators.has(addr)) {
      // Increase existing validator's stake
      const validator = this.validators.get(addr)!;
      validator.stake += stake;
      if (validator.status === ValidatorStatus.JAILED || validator.status === ValidatorStatus.PENDING) {
        validator.activate();
      }
      return { success: true };
    }

    const validator = new Validator(addr, publicKey, stake, ValidatorStatus.ACTIVE, this.currentEpoch);
    this.validators.set(addr, validator);
    return { success: true };
  }

  /**
   * Remove a validator (unstake).
   */
  removeValidator(address: string): { success: boolean; stake: bigint; error?: string } {
    const addr = address.toLowerCase();
    const validator = this.validators.get(addr);
    if (!validator) {
      return { success: false, stake: 0n, error: 'Validator not found' };
    }
    const stake = validator.stake;
    validator.exit();
    return { success: true, stake };
  }

  /**
   * Get the current epoch.
   */
  getOrCreateEpoch(epochNumber: number, startTime: number): Epoch {
    if (!this.epochs.has(epochNumber)) {
      const epoch = new Epoch(epochNumber, startTime);
      const seed = this.computeEpochSeed(epochNumber);
      epoch.assignSlots(this.getActiveValidators(), seed);
      this.epochs.set(epochNumber, epoch);
      this.currentEpoch = epochNumber;
    }
    return this.epochs.get(epochNumber)!;
  }

  /**
   * Compute the seed for an epoch (based on previous epoch data).
   */
  private computeEpochSeed(epochNumber: number): string {
    return keccak256(`epoch:${epochNumber}:${Date.now()}`);
  }

  /**
   * Select the block proposer for a given epoch and slot.
   */
  selectProposer(epochNumber: number, slot: number, startTime: number): string | undefined {
    const epoch = this.getOrCreateEpoch(epochNumber, startTime);
    return epoch.getProposer(slot);
  }

  /**
   * Validate a proposed block against PoS rules.
   */
  validateBlock(block: Block, blockchain: Blockchain): { valid: boolean; error?: string } {
    // Genesis block is always valid
    if (block.index === 0) return { valid: true };

    // Verify the validator exists and is active
    const validator = this.validators.get(block.validator.toLowerCase());
    if (!validator) {
      return { valid: false, error: 'Unknown validator' };
    }
    if (validator.status !== ValidatorStatus.ACTIVE) {
      return { valid: false, error: `Validator is ${validator.status}` };
    }

    // Verify block signature
    if (!block.verifySignature()) {
      return { valid: false, error: 'Invalid block signature' };
    }

    return { valid: true };
  }

  /**
   * Process a newly finalized block — distribute rewards.
   */
  processBlock(block: Block): void {
    if (block.index === 0) return;

    const validator = this.validators.get(block.validator.toLowerCase());
    if (validator) {
      validator.addReward(this.config.blockReward);
      validator.totalProposed++;
      validator.lastProposedSlot = block.index;
    }
  }

  /**
   * Check for double-signing and slash if detected.
   */
  checkDoubleSign(slot: number, validatorAddress: string, blockHash: string): boolean {
    const key = `${slot}:${validatorAddress.toLowerCase()}`;
    if (!this.doubleSignRecords.has(key)) {
      this.doubleSignRecords.set(key, new Set());
    }
    const records = this.doubleSignRecords.get(key)!;
    records.add(blockHash);

    if (records.size > 1) {
      // Double sign detected — slash!
      const validator = this.validators.get(validatorAddress.toLowerCase());
      if (validator) {
        validator.slash(this.config.slashPercentage);
        console.log(`[CONSENSUS] Slashed validator ${validatorAddress} for double-signing at slot ${slot}`);
      }
      return true;
    }
    return false;
  }

  /**
   * Get all active validators.
   */
  getActiveValidators(): Validator[] {
    return [...this.validators.values()].filter((v) => v.status === ValidatorStatus.ACTIVE);
  }

  /**
   * Get all validators.
   */
  getAllValidators(): Validator[] {
    return [...this.validators.values()];
  }

  /**
   * Get a specific validator.
   */
  getValidator(address: string): Validator | undefined {
    return this.validators.get(address.toLowerCase());
  }

  /**
   * Get the total staked amount.
   */
  getTotalStake(): bigint {
    return this.getActiveValidators().reduce((sum, v) => sum + v.stake, 0n);
  }

  /**
   * Get the current epoch number.
   */
  getCurrentEpochNumber(): number {
    return this.currentEpoch;
  }
}
