import { Transaction } from '../core/transaction.js';
/**
 * Transaction pool (mempool) — holds pending transactions
 * ordered by gas price (highest first) with size limits and eviction.
 */
export declare class Mempool {
    private transactions;
    private maxSize;
    constructor(maxSize?: number);
    /**
     * Add a transaction to the mempool.
     */
    addTransaction(tx: Transaction): {
        added: boolean;
        error?: string;
    };
    /**
     * Get transactions sorted by gas price (highest first) for block inclusion.
     */
    getTransactionsForBlock(maxCount: number, maxGas: bigint): Transaction[];
    /**
     * Remove confirmed transactions (after block inclusion).
     */
    removeConfirmed(hashes: string[]): void;
    /**
     * Remove a specific transaction.
     */
    removeTransaction(hash: string): boolean;
    /**
     * Get a specific transaction.
     */
    getTransaction(hash: string): Transaction | undefined;
    /**
     * Check if a transaction exists in the mempool.
     */
    hasTransaction(hash: string): boolean;
    /**
     * Get the current mempool size.
     */
    getSize(): number;
    /**
     * Get all pending transactions.
     */
    getPendingTransactions(): Transaction[];
    /**
     * Get pending transactions for a specific address (sorted by nonce).
     */
    getTransactionsByAddress(address: string): Transaction[];
    /**
     * Find the entry with the lowest gas price.
     */
    private getLowestGasPriceEntry;
    /**
     * Remove stale transactions older than the given age (ms).
     */
    removeStale(maxAgeMs?: number): number;
    /**
     * Clear all transactions.
     */
    clear(): void;
}
//# sourceMappingURL=mempool.d.ts.map