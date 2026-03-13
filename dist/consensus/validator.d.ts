export declare enum ValidatorStatus {
    ACTIVE = "active",
    JAILED = "jailed",
    EXITED = "exited",
    PENDING = "pending"
}
/**
 * Represents a validator in the PoS consensus.
 */
export declare class Validator {
    address: string;
    publicKey: string;
    stake: bigint;
    status: ValidatorStatus;
    joinedEpoch: number;
    lastProposedSlot: number;
    totalProposed: number;
    totalMissed: number;
    slashCount: number;
    reward: bigint;
    constructor(address: string, publicKey: string, stake: bigint, status?: ValidatorStatus, joinedEpoch?: number);
    /**
     * Jail the validator (for misbehavior or missed blocks).
     */
    jail(): void;
    /**
     * Slash the validator: forfeit a percentage of stake.
     */
    slash(percentage?: number): bigint;
    /**
     * Exit the validator set voluntarily.
     */
    exit(): void;
    /**
     * Activate the validator.
     */
    activate(): void;
    /**
     * Add rewards to the validator.
     */
    addReward(amount: bigint): void;
    toJSON(): Record<string, unknown>;
    static fromJSON(json: Record<string, unknown>): Validator;
}
//# sourceMappingURL=validator.d.ts.map