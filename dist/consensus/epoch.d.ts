import { Validator } from './validator.js';
export declare const EPOCH_LENGTH = 32;
export declare const SLOT_TIME = 6000;
export interface SlotAssignment {
    slot: number;
    proposer: string;
}
/**
 * Represents an epoch in the PoS consensus.
 * Each epoch has a set of slot assignments and tracks attestations.
 */
export declare class Epoch {
    epochNumber: number;
    slots: SlotAssignment[];
    attestations: Map<number, Set<string>>;
    finalized: boolean;
    startTime: number;
    constructor(epochNumber: number, startTime: number);
    /**
     * Assign proposers to slots based on validators and a seed.
     * Uses deterministic selection weighted by stake.
     */
    assignSlots(validators: Validator[], seed: string): void;
    /**
     * Select a proposer using weighted random selection based on stake.
     */
    private selectProposer;
    /**
     * Get the proposer for a specific slot.
     */
    getProposer(slot: number): string | undefined;
    /**
     * Add an attestation for a slot from a validator.
     */
    addAttestation(slot: number, validatorAddress: string): void;
    /**
     * Check if a slot has reached 2/3 attestation threshold.
     */
    isSlotFinalized(slot: number, totalValidators: number): boolean;
    /**
     * Check if the epoch is fully finalized (all slots have 2/3 attestation).
     */
    checkFinality(totalValidators: number): boolean;
    /**
     * Get the time at which a specific slot should occur.
     */
    getSlotTime(slot: number): number;
    /**
     * Get the current slot based on time.
     */
    getCurrentSlot(currentTime: number): number;
}
//# sourceMappingURL=epoch.d.ts.map