import { keccak256 } from '../crypto/hash.js';
import { sign, verify, recoverPublicKey, publicKeyToAddress } from '../crypto/keys.js';

export enum TransactionType {
  TRANSFER = 0,
  STAKE = 1,
  UNSTAKE = 2,
  CONTRACT_DEPLOY = 3,
  CONTRACT_CALL = 4,
}

export interface TransactionData {
  type: TransactionType;
  from: string;
  to: string;
  value: bigint;
  fee: bigint;
  nonce: number;
  data: string;       // hex-encoded calldata or contract bytecode
  gasLimit: bigint;
  gasPrice: bigint;
  timestamp: number;
}

export class Transaction {
  public type: TransactionType;
  public from: string;
  public to: string;
  public value: bigint;
  public fee: bigint;
  public nonce: number;
  public data: string;
  public gasLimit: bigint;
  public gasPrice: bigint;
  public timestamp: number;
  public signature: string = '';
  public hash: string = '';

  constructor(data: TransactionData) {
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
  serializeForSigning(): string {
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
  computeHash(): string {
    return keccak256(this.serializeForSigning());
  }

  /**
   * Sign the transaction with a private key.
   */
  sign(privateKey: string): void {
    const msgHash = this.computeHash();
    this.signature = sign(msgHash, privateKey);
    this.hash = msgHash;
  }

  /**
   * Verify the transaction signature matches the `from` address.
   */
  verifySignature(): boolean {
    if (!this.signature) return false;
    try {
      const msgHash = this.computeHash();
      const recoveredPubKey = recoverPublicKey(msgHash, this.signature);
      const recoveredAddress = publicKeyToAddress(recoveredPubKey);
      return recoveredAddress.toLowerCase() === this.from.toLowerCase();
    } catch {
      return false;
    }
  }

  /**
   * Validate transaction fields.
   */
  validate(): { valid: boolean; error?: string } {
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
  maxCost(): bigint {
    return this.value + this.gasLimit * this.gasPrice;
  }

  /**
   * Serialize to a plain object for JSON storage/transmission.
   */
  toJSON(): Record<string, unknown> {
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
  static fromJSON(json: Record<string, unknown>): Transaction {
    const tx = new Transaction({
      type: json.type as TransactionType,
      from: json.from as string,
      to: json.to as string,
      value: BigInt(json.value as string),
      fee: BigInt(json.fee as string),
      nonce: json.nonce as number,
      data: json.data as string,
      gasLimit: BigInt(json.gasLimit as string),
      gasPrice: BigInt(json.gasPrice as string),
      timestamp: json.timestamp as number,
    });
    tx.signature = json.signature as string;
    tx.hash = json.hash as string;
    return tx;
  }
}
