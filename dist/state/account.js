/**
 * Account state representation in the blockchain.
 */
export class Account {
    address;
    balance;
    nonce;
    stakeAmount;
    codeHash; // keccak256 of contract code (empty if EOA)
    storageRoot; // root hash of contract storage trie
    constructor(address, balance = 0n, nonce = 0, stakeAmount = 0n, codeHash = '', storageRoot = '') {
        this.address = address.toLowerCase();
        this.balance = balance;
        this.nonce = nonce;
        this.stakeAmount = stakeAmount;
        this.codeHash = codeHash;
        this.storageRoot = storageRoot;
    }
    /**
     * Check if this is a contract account (has code).
     */
    isContract() {
        return this.codeHash !== '' && this.codeHash !== '0x';
    }
    /**
     * Clone the account for state snapshots.
     */
    clone() {
        return new Account(this.address, this.balance, this.nonce, this.stakeAmount, this.codeHash, this.storageRoot);
    }
    /**
     * Serialize to JSON.
     */
    toJSON() {
        return {
            address: this.address,
            balance: this.balance.toString(),
            nonce: this.nonce,
            stakeAmount: this.stakeAmount.toString(),
            codeHash: this.codeHash,
            storageRoot: this.storageRoot,
        };
    }
    /**
     * Deserialize from JSON.
     */
    static fromJSON(json) {
        return new Account(json.address, BigInt(json.balance), json.nonce, BigInt(json.stakeAmount), json.codeHash, json.storageRoot);
    }
}
//# sourceMappingURL=account.js.map