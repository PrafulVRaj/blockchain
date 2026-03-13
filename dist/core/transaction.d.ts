export declare enum TransactionType {
    TRANSFER = 0,
    STAKE = 1,
    UNSTAKE = 2,
    CONTRACT_DEPLOY = 3,
    CONTRACT_CALL = 4
}
export interface TransactionData {
    type: TransactionType;
    from: string;
    to: string;
    value: bigint;
    fee: bigint;
    nonce: number;
    data: string;
    gasLimit: bigint;
    gasPrice: bigint;
    timestamp: number;
}
export declare class Transaction {
    type: TransactionType;
    from: string;
    to: string;
    value: bigint;
    fee: bigint;
    nonce: number;
    data: string;
    gasLimit: bigint;
    gasPrice: bigint;
    timestamp: number;
    signature: string;
    hash: string;
    constructor(data: TransactionData);
    /**
     * Serialize transaction fields for signing (excludes signature).
     */
    serializeForSigning(): string;
    /**
     * Compute transaction hash from serialized fields.
     */
    computeHash(): string;
    /**
     * Sign the transaction with a private key.
     */
    sign(privateKey: string): void;
    /**
     * Verify the transaction signature matches the `from` address.
     */
    verifySignature(): boolean;
    /**
     * Validate transaction fields.
     */
    validate(): {
        valid: boolean;
        error?: string;
    };
    /**
     * Compute the maximum cost of this transaction (value + gas * gasPrice).
     */
    maxCost(): bigint;
    /**
     * Serialize to a plain object for JSON storage/transmission.
     */
    toJSON(): Record<string, unknown>;
    /**
     * Deserialize from a plain object.
     */
    static fromJSON(json: Record<string, unknown>): Transaction;
}
//# sourceMappingURL=transaction.d.ts.map