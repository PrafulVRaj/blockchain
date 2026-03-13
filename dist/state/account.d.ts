/**
 * Account state representation in the blockchain.
 */
export declare class Account {
    address: string;
    balance: bigint;
    nonce: number;
    stakeAmount: bigint;
    codeHash: string;
    storageRoot: string;
    constructor(address: string, balance?: bigint, nonce?: number, stakeAmount?: bigint, codeHash?: string, storageRoot?: string);
    /**
     * Check if this is a contract account (has code).
     */
    isContract(): boolean;
    /**
     * Clone the account for state snapshots.
     */
    clone(): Account;
    /**
     * Serialize to JSON.
     */
    toJSON(): Record<string, unknown>;
    /**
     * Deserialize from JSON.
     */
    static fromJSON(json: Record<string, unknown>): Account;
}
//# sourceMappingURL=account.d.ts.map