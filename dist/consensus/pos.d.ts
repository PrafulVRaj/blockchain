import { Block } from '../core/block.js';
import { Blockchain } from '../core/blockchain.js';
import { Validator } from './validator.js';
import { Epoch } from './epoch.js';
export declare const MIN_STAKE: bigint;
export declare const BLOCK_REWARD: bigint;
export declare const SLASH_PERCENTAGE = 5;
export interface ConsensusConfig {
    minStake: bigint;
    blockReward: bigint;
    slashPercentage: number;
    epochLength: number;
    slotTime: number;
}
/**
 * Proof-of-Stake consensus engine.
 */
export declare class ProofOfStake {
    private validators;
    private epochs;
    private currentEpoch;
    private config;
    private doubleSignRecords;
    constructor(config?: Partial<ConsensusConfig>);
    /**
     * Register a new validator.
     */
    addValidator(address: string, publicKey: string, stake: bigint): {
        success: boolean;
        error?: string;
    };
    /**
     * Remove a validator (unstake).
     */
    removeValidator(address: string): {
        success: boolean;
        stake: bigint;
        error?: string;
    };
    /**
     * Get the current epoch.
     */
    getOrCreateEpoch(epochNumber: number, startTime: number): Epoch;
    /**
     * Compute the seed for an epoch (based on previous epoch data).
     */
    private computeEpochSeed;
    /**
     * Select the block proposer for a given epoch and slot.
     */
    selectProposer(epochNumber: number, slot: number, startTime: number): string | undefined;
    /**
     * Validate a proposed block against PoS rules.
     */
    validateBlock(block: Block, blockchain: Blockchain): {
        valid: boolean;
        error?: string;
    };
    /**
     * Process a newly finalized block — distribute rewards.
     */
    processBlock(block: Block): void;
    /**
     * Check for double-signing and slash if detected.
     */
    checkDoubleSign(slot: number, validatorAddress: string, blockHash: string): boolean;
    /**
     * Get all active validators.
     */
    getActiveValidators(): Validator[];
    /**
     * Get all validators.
     */
    getAllValidators(): Validator[];
    /**
     * Get a specific validator.
     */
    getValidator(address: string): Validator | undefined;
    /**
     * Get the total staked amount.
     */
    getTotalStake(): bigint;
    /**
     * Get the current epoch number.
     */
    getCurrentEpochNumber(): number;
}
//# sourceMappingURL=pos.d.ts.map