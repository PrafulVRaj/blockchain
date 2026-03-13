import { StateManager } from '../state/stateManager.js';
/**
 * Bridges our StateManager to the EVM's state interface requirements.
 * Allows the EVM engine to read/write accounts and storage
 * through our LevelDB-backed state.
 */
export declare class EVMStateInterface {
    private stateManager;
    constructor(stateManager: StateManager);
    /**
     * Get account balance.
     */
    getBalance(address: string): bigint;
    /**
     * Set account balance.
     */
    setBalance(address: string, balance: bigint): void;
    /**
     * Get account nonce.
     */
    getNonce(address: string): number;
    /**
     * Set account nonce.
     */
    setNonce(address: string, nonce: number): void;
    /**
     * Get contract code.
     */
    getCode(address: string): string | undefined;
    /**
     * Set contract code.
     */
    setCode(address: string, code: string): void;
    /**
     * Get storage value.
     */
    getStorage(address: string, key: string): string;
    /**
     * Set storage value.
     */
    setStorage(address: string, key: string, value: string): void;
    /**
     * Check if an account is a contract.
     */
    isContract(address: string): boolean;
    /**
     * Check if an account exists.
     */
    accountExists(address: string): boolean;
    /**
     * Take state snapshot.
     */
    snapshot(): void;
    /**
     * Revert to last snapshot.
     */
    revert(): void;
    /**
     * Commit current state.
     */
    commit(): void;
}
//# sourceMappingURL=stateInterface.d.ts.map