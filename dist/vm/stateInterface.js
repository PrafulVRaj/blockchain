/**
 * Bridges our StateManager to the EVM's state interface requirements.
 * Allows the EVM engine to read/write accounts and storage
 * through our LevelDB-backed state.
 */
export class EVMStateInterface {
    stateManager;
    constructor(stateManager) {
        this.stateManager = stateManager;
    }
    /**
     * Get account balance.
     */
    getBalance(address) {
        return this.stateManager.getBalance(address);
    }
    /**
     * Set account balance.
     */
    setBalance(address, balance) {
        const account = this.stateManager.getAccount(address);
        account.balance = balance;
    }
    /**
     * Get account nonce.
     */
    getNonce(address) {
        return this.stateManager.getNonce(address);
    }
    /**
     * Set account nonce.
     */
    setNonce(address, nonce) {
        const account = this.stateManager.getAccount(address);
        account.nonce = nonce;
    }
    /**
     * Get contract code.
     */
    getCode(address) {
        return this.stateManager.getContractCode(address);
    }
    /**
     * Set contract code.
     */
    setCode(address, code) {
        this.stateManager.setContractCode(address, code);
    }
    /**
     * Get storage value.
     */
    getStorage(address, key) {
        return this.stateManager.getContractStorage(address, key);
    }
    /**
     * Set storage value.
     */
    setStorage(address, key, value) {
        this.stateManager.setContractStorage(address, key, value);
    }
    /**
     * Check if an account is a contract.
     */
    isContract(address) {
        return this.stateManager.getAccount(address).isContract();
    }
    /**
     * Check if an account exists.
     */
    accountExists(address) {
        const account = this.stateManager.getAccount(address);
        return account.balance > 0n || account.nonce > 0 || account.isContract();
    }
    /**
     * Take state snapshot.
     */
    snapshot() {
        this.stateManager.takeSnapshot();
    }
    /**
     * Revert to last snapshot.
     */
    revert() {
        this.stateManager.revert();
    }
    /**
     * Commit current state.
     */
    commit() {
        this.stateManager.commit();
    }
}
//# sourceMappingURL=stateInterface.js.map