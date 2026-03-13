import { keccak256 } from '../crypto/hash.js';
import { sign, recoverPublicKey, publicKeyToAddress } from '../crypto/keys.js';
export var TransactionType;
(function (TransactionType) {
    TransactionType[TransactionType["TRANSFER"] = 0] = "TRANSFER";
    TransactionType[TransactionType["STAKE"] = 1] = "STAKE";
    TransactionType[TransactionType["UNSTAKE"] = 2] = "UNSTAKE";
    TransactionType[TransactionType["CONTRACT_DEPLOY"] = 3] = "CONTRACT_DEPLOY";
    TransactionType[TransactionType["CONTRACT_CALL"] = 4] = "CONTRACT_CALL";
})(TransactionType || (TransactionType = {}));
export class Transaction {
    type;
    from;
    to;
    value;
    fee;
    nonce;
    data;
    gasLimit;
    gasPrice;
    timestamp;
    signature = '';
    hash = '';
    constructor(data) {
        this.type = data.type;
        this.from = data.from.toLowerCase();
        this.to = data.to.toLowerCase();
        this.value = data.value;
        this.fee = data.fee;
        this.nonce = data.nonce;
        this.data = data.data;
        this.gasLimit = data.gasLimit;
        this.gasPrice = data.gasPrice;
        this.timestamp = data.timestamp;
        this.hash = this.computeHash();
    }
    /**
     * Serialize transaction fields for signing (excludes signature).
     */
    serializeForSigning() {
        return JSON.stringify({
            type: this.type,
            from: this.from,
            to: this.to,
            value: this.value.toString(),
            fee: this.fee.toString(),
            nonce: this.nonce,
            data: this.data,
            gasLimit: this.gasLimit.toString(),
            gasPrice: this.gasPrice.toString(),
            timestamp: this.timestamp,
        });
    }
    /**
     * Compute transaction hash from serialized fields.
     */
    computeHash() {
        return keccak256(this.serializeForSigning());
    }
    /**
     * Sign the transaction with a private key.
     */
    sign(privateKey) {
        const msgHash = this.computeHash();
        this.signature = sign(msgHash, privateKey);
        this.hash = msgHash;
    }
    /**
     * Verify the transaction signature matches the `from` address.
     */
    verifySignature() {
        if (!this.signature)
            return false;
        try {
            const msgHash = this.computeHash();
            const recoveredPubKey = recoverPublicKey(msgHash, this.signature);
            const recoveredAddress = publicKeyToAddress(recoveredPubKey);
            return recoveredAddress.toLowerCase() === this.from.toLowerCase();
        }
        catch {
            return false;
        }
    }
    /**
     * Validate transaction fields.
     */
    validate() {
        if (!this.from || !this.from.startsWith('0x') || this.from.length !== 42) {
            return { valid: false, error: 'Invalid from address' };
        }
        if (this.type !== TransactionType.CONTRACT_DEPLOY) {
            if (!this.to || !this.to.startsWith('0x') || this.to.length !== 42) {
                return { valid: false, error: 'Invalid to address' };
            }
        }
        if (this.value < 0n) {
            return { valid: false, error: 'Value must be non-negative' };
        }
        if (this.nonce < 0) {
            return { valid: false, error: 'Nonce must be non-negative' };
        }
        if (this.gasLimit <= 0n) {
            return { valid: false, error: 'Gas limit must be positive' };
        }
        if (this.gasPrice < 0n) {
            return { valid: false, error: 'Gas price must be non-negative' };
        }
        if (!this.verifySignature()) {
            return { valid: false, error: 'Invalid signature' };
        }
        return { valid: true };
    }
    /**
     * Compute the maximum cost of this transaction (value + gas * gasPrice).
     */
    maxCost() {
        return this.value + this.gasLimit * this.gasPrice;
    }
    /**
     * Serialize to a plain object for JSON storage/transmission.
     */
    toJSON() {
        return {
            type: this.type,
            from: this.from,
            to: this.to,
            value: this.value.toString(),
            fee: this.fee.toString(),
            nonce: this.nonce,
            data: this.data,
            gasLimit: this.gasLimit.toString(),
            gasPrice: this.gasPrice.toString(),
            timestamp: this.timestamp,
            signature: this.signature,
            hash: this.hash,
        };
    }
    /**
     * Deserialize from a plain object.
     */
    static fromJSON(json) {
        const tx = new Transaction({
            type: json.type,
            from: json.from,
            to: json.to,
            value: BigInt(json.value),
            fee: BigInt(json.fee),
            nonce: json.nonce,
            data: json.data,
            gasLimit: BigInt(json.gasLimit),
            gasPrice: BigInt(json.gasPrice),
            timestamp: json.timestamp,
        });
        tx.signature = json.signature;
        tx.hash = json.hash;
        return tx;
    }
}
//# sourceMappingURL=transaction.js.map