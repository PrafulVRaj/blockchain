import { keccak256 } from '../crypto/hash.js';

export enum ValidatorStatus {
  ACTIVE = 'active',
  JAILED = 'jailed',
  EXITED = 'exited',
  PENDING = 'pending',
}

/**
 * Represents a validator in the PoS consensus.
 */
export class Validator {
  public address: string;
  public publicKey: string;
  public stake: bigint;
  public status: ValidatorStatus;
  public joinedEpoch: number;
  public lastProposedSlot: number;
  public totalProposed: number;
  public totalMissed: number;
  public slashCount: number;
  public reward: bigint;

  constructor(
    address: string,
    publicKey: string,
    stake: bigint,
    status: ValidatorStatus = ValidatorStatus.PENDING,
    joinedEpoch: number = 0,
  ) {
    this.address = address.toLowerCase();
    this.publicKey = publicKey;
    this.stake = stake;
    this.status = status;
    this.joinedEpoch = joinedEpoch;
    this.lastProposedSlot = -1;
    this.totalProposed = 0;
    this.totalMissed = 0;
    this.slashCount = 0;
    this.reward = 0n;
  }

  /**
   * Jail the validator (for misbehavior or missed blocks).
   */
  jail(): void {
    this.status = ValidatorStatus.JAILED;
  }

  /**
   * Slash the validator: forfeit a percentage of stake.
   */
  slash(percentage: number = 5): bigint {
    const penalty = (this.stake * BigInt(percentage)) / 100n;
    this.stake -= penalty;
    this.slashCount++;
    if (this.slashCount >= 3) {
      this.status = ValidatorStatus.EXITED;
    } else {
      this.status = ValidatorStatus.JAILED;
    }
    return penalty;
  }

  /**
   * Exit the validator set voluntarily.
   */
  exit(): void {
    this.status = ValidatorStatus.EXITED;
  }

  /**
   * Activate the validator.
   */
  activate(): void {
    if (this.status !== ValidatorStatus.EXITED) {
      this.status = ValidatorStatus.ACTIVE;
    }
  }

  /**
   * Add rewards to the validator.
   */
  addReward(amount: bigint): void {
    this.reward += amount;
  }

  toJSON(): Record<string, unknown> {
    return {
      address: this.address,
      publicKey: this.publicKey,
      stake: this.stake.toString(),
      status: this.status,
      joinedEpoch: this.joinedEpoch,
      lastProposedSlot: this.lastProposedSlot,
      totalProposed: this.totalProposed,
      totalMissed: this.totalMissed,
      slashCount: this.slashCount,
      reward: this.reward.toString(),
    };
  }

  static fromJSON(json: Record<string, unknown>): Validator {
    const v = new Validator(
      json.address as string,
      json.publicKey as string,
      BigInt(json.stake as string),
      json.status as ValidatorStatus,
      json.joinedEpoch as number,
    );
    v.lastProposedSlot = json.lastProposedSlot as number;
    v.totalProposed = json.totalProposed as number;
    v.totalMissed = json.totalMissed as number;
    v.slashCount = json.slashCount as number;
    v.reward = BigInt(json.reward as string);
    return v;
  }
}
