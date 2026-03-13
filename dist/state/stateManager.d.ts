import { Account } from './account.js';
import { Database } from './db.js';
import { Transaction } from '../core/transaction.js';
/**
 * Manages the world state — all account balances, nonces, stakes, and contract storage.
 * Provides atomic state transitions with commit/revert support.
 */
export declare class StateManager {
    private accounts;
    private contractCode;
    private contractStorage;
    private snapshot;
    private db;
    constructor(db?: Database);
    /**
     * Load state from the persistent database.
     */
    loadFromDB(): Promise<void>;
    /**
     * Persist current state to the database.
     */
    saveToDB(): Promise<void>;
    /**
     * Get or create an account.
     */
    getAccount(address: string): Account;
    /**
     * Set an account directly.
     */
    setAccount(address: string, account: Account): void;
    /**
     * Get balance for an address.
     */
    getBalance(address: string): bigint;
    /**
     * Get nonce for an address.
     */
    getNonce(address: string): number;
    /**
     * Store contract bytecode.
     */
    setContractCode(address: string, code: string): void;
    /**
     * Get contract bytecode.
     */
    getContractCode(address: string): string | undefined;
    /**
     * Set contract storage value.
     */
    setContractStorage(address: string, key: string, value: string): void;
    /**
     * Get contract storage value.
     */
    getContractStorage(address: string, key: string): string;
    /**
     * Take a state snapshot (for revert).
     */
    takeSnapshot(): void;
    /**
     * Revert to the last snapshot.
     */
    revert(): void;
    /**
     * Commit the current state (discard snapshot).
     */
    commit(): void;
    /**
     * Apply a transfer transaction to the state.
     * Returns gas used.
     */
    applyTransaction(tx: Transaction): {
        success: boolean;
        gasUsed: bigint;
        error?: string;
    };
    /**
     * Compute a state root from all accounts (simplified Merkle hash).
     */
    computeStateRoot(): string;
    /**
     * Get all validator accounts (those with non-zero stake).
     */
    getValidators(): Account[];
    /**
     * Get all accounts.
     */
    getAllAccounts(): Account[];
}
//# sourceMappingURL=stateManager.d.ts.map