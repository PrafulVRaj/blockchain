import { Account } from './account.js';
import { TransactionType } from '../core/transaction.js';
import { keccak256 } from '../crypto/hash.js';
/**
 * Manages the world state — all account balances, nonces, stakes, and contract storage.
 * Provides atomic state transitions with commit/revert support.
 */
export class StateManager {
    accounts = new Map();
    contractCode = new Map(); // address -> bytecode hex
    contractStorage = new Map(); // address -> (key -> value)
    snapshot = null;
    db = null;
    constructor(db) {
        this.db = db ?? null;
    }
    /**
     * Load state from the persistent database.
     */
    async loadFromDB() {
        if (!this.db)
            return;
        for await (const { key, value } of this.db.iterate('state')) {
            const account = Account.fromJSON(JSON.parse(value));
            this.accounts.set(key, account);
        }
        for await (const { key, value } of this.db.iterate('code')) {
            this.contractCode.set(key, value);
        }
    }
    /**
     * Persist current state to the database.
     */
    async saveToDB() {
        if (!this.db)
            return;
        const ops = [];
        for (const [addr, account] of this.accounts) {
            ops.push({ type: 'put', prefix: 'state', id: addr, value: JSON.stringify(account.toJSON()) });
        }
        for (const [addr, code] of this.contractCode) {
            ops.push({ type: 'put', prefix: 'code', id: addr, value: code });
        }
        await this.db.batch(ops);
    }
    /**
     * Get or create an account.
     */
    getAccount(address) {
        const addr = address.toLowerCase();
        let account = this.accounts.get(addr);
        if (!account) {
            account = new Account(addr);
            this.accounts.set(addr, account);
        }
        return account;
    }
    /**
     * Set an account directly.
     */
    setAccount(address, account) {
        this.accounts.set(address.toLowerCase(), account);
    }
    /**
     * Get balance for an address.
     */
    getBalance(address) {
        return this.getAccount(address).balance;
    }
    /**
     * Get nonce for an address.
     */
    getNonce(address) {
        return this.getAccount(address).nonce;
    }
    /**
     * Store contract bytecode.
     */
    setContractCode(address, code) {
        const addr = address.toLowerCase();
        this.contractCode.set(addr, code);
        const account = this.getAccount(addr);
        account.codeHash = keccak256(code);
    }
    /**
     * Get contract bytecode.
     */
    getContractCode(address) {
        return this.contractCode.get(address.toLowerCase());
    }
    /**
     * Set contract storage value.
     */
    setContractStorage(address, key, value) {
        const addr = address.toLowerCase();
        if (!this.contractStorage.has(addr)) {
            this.contractStorage.set(addr, new Map());
        }
        this.contractStorage.get(addr).set(key, value);
    }
    /**
     * Get contract storage value.
     */
    getContractStorage(address, key) {
        const addr = address.toLowerCase();
        return this.contractStorage.get(addr)?.get(key) ?? '0x' + '00'.repeat(32);
    }
    /**
     * Take a state snapshot (for revert).
     */
    takeSnapshot() {
        this.snapshot = new Map();
        for (const [addr, account] of this.accounts) {
            this.snapshot.set(addr, account.clone());
        }
    }
    /**
     * Revert to the last snapshot.
     */
    revert() {
        if (this.snapshot) {
            this.accounts = this.snapshot;
            this.snapshot = null;
        }
    }
    /**
     * Commit the current state (discard snapshot).
     */
    commit() {
        this.snapshot = null;
    }
    /**
     * Apply a transfer transaction to the state.
     * Returns gas used.
     */
    applyTransaction(tx) {
        const fromAccount = this.getAccount(tx.from);
        const toAccount = this.getAccount(tx.to);
        // Verify nonce
        if (tx.nonce !== fromAccount.nonce) {
            return { success: false, gasUsed: 0n, error: `Invalid nonce: expected ${fromAccount.nonce}, got ${tx.nonce}` };
        }
        const gasCost = tx.gasLimit * tx.gasPrice;
        const totalCost = tx.value + gasCost;
        // Verify sufficient balance
        if (fromAccount.balance < totalCost) {
            return { success: false, gasUsed: 0n, error: 'Insufficient balance' };
        }
        switch (tx.type) {
            case TransactionType.TRANSFER:
                fromAccount.balance -= tx.value + gasCost;
                fromAccount.nonce++;
                toAccount.balance += tx.value;
                return { success: true, gasUsed: 21000n }; // base tx gas
            case TransactionType.STAKE:
                if (tx.value < 1000n * 10n ** 18n) { // Min 1000 tokens (in wei)
                    return { success: false, gasUsed: 0n, error: 'Minimum stake is 1000 tokens' };
                }
                fromAccount.balance -= tx.value + gasCost;
                fromAccount.stakeAmount += tx.value;
                fromAccount.nonce++;
                return { success: true, gasUsed: 21000n };
            case TransactionType.UNSTAKE:
                if (fromAccount.stakeAmount < tx.value) {
                    return { success: false, gasUsed: 0n, error: 'Insufficient staked amount' };
                }
                fromAccount.stakeAmount -= tx.value;
                fromAccount.balance += tx.value - gasCost;
                fromAccount.nonce++;
                return { success: true, gasUsed: 21000n };
            case TransactionType.CONTRACT_DEPLOY:
            case TransactionType.CONTRACT_CALL:
                // These are handled by the EVM transaction processor
                fromAccount.nonce++;
                fromAccount.balance -= gasCost;
                return { success: true, gasUsed: tx.gasLimit };
            default:
                return { success: false, gasUsed: 0n, error: 'Unknown transaction type' };
        }
    }
    /**
     * Compute a state root from all accounts (simplified Merkle hash).
     */
    computeStateRoot() {
        const sortedAddresses = [...this.accounts.keys()].sort();
        const stateData = sortedAddresses.map((addr) => {
            const account = this.accounts.get(addr);
            return JSON.stringify(account.toJSON());
        }).join('|');
        return keccak256(stateData || 'empty');
    }
    /**
     * Get all validator accounts (those with non-zero stake).
     */
    getValidators() {
        return [...this.accounts.values()].filter((a) => a.stakeAmount > 0n);
    }
    /**
     * Get all accounts.
     */
    getAllAccounts() {
        return [...this.accounts.values()];
    }
}
//# sourceMappingURL=stateManager.js.map