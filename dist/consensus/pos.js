import { Validator, ValidatorStatus } from './validator.js';
import { Epoch, EPOCH_LENGTH, SLOT_TIME } from './epoch.js';
import { keccak256 } from '../crypto/hash.js';
export const MIN_STAKE = 1000n * 10n ** 18n; // 1000 tokens in wei
export const BLOCK_REWARD = 2n * 10n ** 18n; // 2 tokens per block
export const SLASH_PERCENTAGE = 5;
const DEFAULT_CONSENSUS_CONFIG = {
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
    validators = new Map();
    epochs = new Map();
    currentEpoch = 0;
    config;
    doubleSignRecords = new Map(); // slot key -> set of block hashes
    constructor(config = {}) {
        this.config = { ...DEFAULT_CONSENSUS_CONFIG, ...config };
    }
    /**
     * Register a new validator.
     */
    addValidator(address, publicKey, stake) {
        if (stake < this.config.minStake) {
            return { success: false, error: `Minimum stake is ${this.config.minStake.toString()} wei` };
        }
        const addr = address.toLowerCase();
        if (this.validators.has(addr)) {
            // Increase existing validator's stake
            const validator = this.validators.get(addr);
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
    removeValidator(address) {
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
    getOrCreateEpoch(epochNumber, startTime) {
        if (!this.epochs.has(epochNumber)) {
            const epoch = new Epoch(epochNumber, startTime);
            const seed = this.computeEpochSeed(epochNumber);
            epoch.assignSlots(this.getActiveValidators(), seed);
            this.epochs.set(epochNumber, epoch);
            this.currentEpoch = epochNumber;
        }
        return this.epochs.get(epochNumber);
    }
    /**
     * Compute the seed for an epoch (based on previous epoch data).
     */
    computeEpochSeed(epochNumber) {
        return keccak256(`epoch:${epochNumber}:${Date.now()}`);
    }
    /**
     * Select the block proposer for a given epoch and slot.
     */
    selectProposer(epochNumber, slot, startTime) {
        const epoch = this.getOrCreateEpoch(epochNumber, startTime);
        return epoch.getProposer(slot);
    }
    /**
     * Validate a proposed block against PoS rules.
     */
    validateBlock(block, blockchain) {
        // Genesis block is always valid
        if (block.index === 0)
            return { valid: true };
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
    processBlock(block) {
        if (block.index === 0)
            return;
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
    checkDoubleSign(slot, validatorAddress, blockHash) {
        const key = `${slot}:${validatorAddress.toLowerCase()}`;
        if (!this.doubleSignRecords.has(key)) {
            this.doubleSignRecords.set(key, new Set());
        }
        const records = this.doubleSignRecords.get(key);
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
    getActiveValidators() {
        return [...this.validators.values()].filter((v) => v.status === ValidatorStatus.ACTIVE);
    }
    /**
     * Get all validators.
     */
    getAllValidators() {
        return [...this.validators.values()];
    }
    /**
     * Get a specific validator.
     */
    getValidator(address) {
        return this.validators.get(address.toLowerCase());
    }
    /**
     * Get the total staked amount.
     */
    getTotalStake() {
        return this.getActiveValidators().reduce((sum, v) => sum + v.stake, 0n);
    }
    /**
     * Get the current epoch number.
     */
    getCurrentEpochNumber() {
        return this.currentEpoch;
    }
}
//# sourceMappingURL=pos.js.map