import { Validator, ValidatorStatus } from './validator.js';
import { keccak256 } from '../crypto/hash.js';

export const EPOCH_LENGTH = 32;   // 32 slots per epoch
export const SLOT_TIME = 6000;    // 6 seconds per slot (ms)

export interface SlotAssignment {
  slot: number;
  proposer: string;  // validator address
}

/**
 * Represents an epoch in the PoS consensus.
 * Each epoch has a set of slot assignments and tracks attestations.
 */
export class Epoch {
  public epochNumber: number;
  public slots: SlotAssignment[] = [];
  public attestations: Map<number, Set<string>> = new Map(); // slot -> set of attester addresses
  public finalized: boolean = false;
  public startTime: number;

  constructor(epochNumber: number, startTime: number) {
    this.epochNumber = epochNumber;
    this.startTime = startTime;
  }

  /**
   * Assign proposers to slots based on validators and a seed.
   * Uses deterministic selection weighted by stake.
   */
  assignSlots(validators: Validator[], seed: string): void {
    const activeValidators = validators.filter((v) => v.status === ValidatorStatus.ACTIVE);
    if (activeValidators.length === 0) return;

    this.slots = [];

    for (let slot = 0; slot < EPOCH_LENGTH; slot++) {
      const slotSeed = keccak256(`${seed}:${this.epochNumber}:${slot}`);
      const proposer = this.selectProposer(activeValidators, slotSeed);
      this.slots.push({ slot, proposer: proposer.address });
    }
  }

  /**
   * Select a proposer using weighted random selection based on stake.
   */
  private selectProposer(validators: Validator[], seed: string): Validator {
    const totalStake = validators.reduce((sum, v) => sum + v.stake, 0n);
    if (totalStake === 0n) return validators[0]!;

    // Convert seed to a large number for weighted selection
    const seedNum = BigInt('0x' + seed.slice(0, 16));
    const target = seedNum % totalStake;

    let cumulative = 0n;
    for (const validator of validators) {
      cumulative += validator.stake;
      if (cumulative > target) {
        return validator;
      }
    }

    return validators[validators.length - 1]!;
  }

  /**
   * Get the proposer for a specific slot.
   */
  getProposer(slot: number): string | undefined {
    return this.slots.find((s) => s.slot === slot)?.proposer;
  }

  /**
   * Add an attestation for a slot from a validator.
   */
  addAttestation(slot: number, validatorAddress: string): void {
    if (!this.attestations.has(slot)) {
      this.attestations.set(slot, new Set());
    }
    this.attestations.get(slot)!.add(validatorAddress.toLowerCase());
  }

  /**
   * Check if a slot has reached 2/3 attestation threshold.
   */
  isSlotFinalized(slot: number, totalValidators: number): boolean {
    const attestors = this.attestations.get(slot);
    if (!attestors) return false;
    return attestors.size >= Math.ceil((totalValidators * 2) / 3);
  }

  /**
   * Check if the epoch is fully finalized (all slots have 2/3 attestation).
   */
  checkFinality(totalValidators: number): boolean {
    if (this.slots.length === 0) return false;
    const finalizedSlots = this.slots.filter((s) =>
      this.isSlotFinalized(s.slot, totalValidators)
    );
    this.finalized = finalizedSlots.length >= Math.ceil(EPOCH_LENGTH * 2 / 3);
    return this.finalized;
  }

  /**
   * Get the time at which a specific slot should occur.
   */
  getSlotTime(slot: number): number {
    return this.startTime + slot * SLOT_TIME;
  }

  /**
   * Get the current slot based on time.
   */
  getCurrentSlot(currentTime: number): number {
    const elapsed = currentTime - this.startTime;
    return Math.floor(elapsed / SLOT_TIME);
  }
}
