import { Transaction } from './transaction.js';
export interface BlockHeader {
    index: number;
    timestamp: number;
    previousHash: string;
    merkleRoot: string;
    stateRoot: string;
    validator: string;
    chainId: number;
    gasLimit: bigint;
    gasUsed: bigint;
}
export declare class Block {
    index: number;
    timestamp: number;
    previousHash: string;
    merkleRoot: string;
    stateRoot: string;
    validator: string;
    chainId: number;
    gasLimit: bigint;
    gasUsed: bigint;
    transactions: Transaction[];
    hash: string;
    signature: string;
    constructor(header: BlockHeader, transactions: Transaction[]);
    /**
     * Serialize block header for hashing.
     */
    serializeHeader(): string;
    /**
     * Compute block hash from header.
     */
    computeHash(): string;
    /**
     * Sign the block with the validator's private key.
     */
    sign(validatorPrivateKey: string): void;
    /**
     * Verify the block's signature matches the declared validator.
     */
    verifySignature(): boolean;
    /**
     * Validate block integrity.
     */
    validate(previousBlock: Block | null): {
        valid: boolean;
        error?: string;
    };
    /**
     * Check if this is the genesis block.
     */
    isGenesis(): boolean;
    /**
     * Serialize to JSON for storage/transmission.
     */
    toJSON(): Record<string, unknown>;
    /**
     * Deserialize from JSON.
     */
    static fromJSON(json: Record<string, unknown>): Block;
    /**
     * Create the genesis block.
     */
    static createGenesis(chainId: number, timestamp?: number): Block;
}
//# sourceMappingURL=block.d.ts.map