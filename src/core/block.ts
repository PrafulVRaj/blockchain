import { keccak256 } from '../crypto/hash.js';
import { sign, verify, recoverPublicKey, publicKeyToAddress } from '../crypto/keys.js';
import { computeMerkleRoot } from '../crypto/merkle.js';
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

export class Block {
  // Header fields
  public index: number;
  public timestamp: number;
  public previousHash: string;
  public merkleRoot: string;
  public stateRoot: string;
  public validator: string;
  public chainId: number;
  public gasLimit: bigint;
  public gasUsed: bigint;

  // Body
  public transactions: Transaction[];

  // Sealing
  public hash: string = '';
  public signature: string = '';

  constructor(
    header: BlockHeader,
    transactions: Transaction[],
  ) {
    this.index = header.index;
    this.timestamp = header.timestamp;
    this.previousHash = header.previousHash;
    this.stateRoot = header.stateRoot;
    this.validator = header.validator;
    this.chainId = header.chainId;
    this.gasLimit = header.gasLimit;
    this.gasUsed = header.gasUsed;
    this.transactions = transactions;

    // Compute merkle root from transactions
    const txHashes = transactions.map((tx) => tx.hash);
    this.merkleRoot = txHashes.length > 0 ? computeMerkleRoot(txHashes) : keccak256('');

    this.hash = this.computeHash();
  }

  /**
   * Serialize block header for hashing.
   */
  serializeHeader(): string {
    return JSON.stringify({
      index: this.index,
      timestamp: this.timestamp,
      previousHash: this.previousHash,
      merkleRoot: this.merkleRoot,
      stateRoot: this.stateRoot,
      validator: this.validator,
      chainId: this.chainId,
      gasLimit: this.gasLimit.toString(),
      gasUsed: this.gasUsed.toString(),
    });
  }

  /**
   * Compute block hash from header.
   */
  computeHash(): string {
    return keccak256(this.serializeHeader());
  }

  /**
   * Sign the block with the validator's private key.
   */
  sign(validatorPrivateKey: string): void {
    const msgHash = this.computeHash();
    this.signature = sign(msgHash, validatorPrivateKey);
    this.hash = msgHash;
  }

  /**
   * Verify the block's signature matches the declared validator.
   */
  verifySignature(): boolean {
    if (!this.signature) return false;
    try {
      const msgHash = this.computeHash();
      const recoveredPubKey = recoverPublicKey(msgHash, this.signature);
      const recoveredAddress = publicKeyToAddress(recoveredPubKey);
      return recoveredAddress.toLowerCase() === this.validator.toLowerCase();
    } catch {
      return false;
    }
  }

  /**
   * Validate block integrity.
   */
  validate(previousBlock: Block | null): { valid: boolean; error?: string } {
    // Genesis block
    if (this.index === 0) {
      if (this.previousHash !== '0'.repeat(64)) {
        return { valid: false, error: 'Genesis block must have zero previous hash' };
      }
      return { valid: true };
    }

    if (!previousBlock) {
      return { valid: false, error: 'Previous block required for non-genesis block' };
    }

    if (this.index !== previousBlock.index + 1) {
      return { valid: false, error: `Invalid index: expected ${previousBlock.index + 1}, got ${this.index}` };
    }

    if (this.previousHash !== previousBlock.hash) {
      return { valid: false, error: 'Previous hash mismatch' };
    }

    if (this.timestamp <= previousBlock.timestamp) {
      return { valid: false, error: 'Block timestamp must be after previous block' };
    }

    // Verify merkle root
    const txHashes = this.transactions.map((tx) => tx.hash);
    const expectedMerkle = txHashes.length > 0 ? computeMerkleRoot(txHashes) : keccak256('');
    if (this.merkleRoot !== expectedMerkle) {
      return { valid: false, error: 'Merkle root mismatch' };
    }

    // Verify block hash
    if (this.hash !== this.computeHash()) {
      return { valid: false, error: 'Block hash mismatch' };
    }

    // Verify gas usage
    if (this.gasUsed > this.gasLimit) {
      return { valid: false, error: 'Gas used exceeds gas limit' };
    }

    return { valid: true };
  }

  /**
   * Check if this is the genesis block.
   */
  isGenesis(): boolean {
    return this.index === 0 && this.previousHash === '0'.repeat(64);
  }

  /**
   * Serialize to JSON for storage/transmission.
   */
  toJSON(): Record<string, unknown> {
    return {
      index: this.index,
      timestamp: this.timestamp,
      previousHash: this.previousHash,
      merkleRoot: this.merkleRoot,
      stateRoot: this.stateRoot,
      validator: this.validator,
      chainId: this.chainId,
      gasLimit: this.gasLimit.toString(),
      gasUsed: this.gasUsed.toString(),
      transactions: this.transactions.map((tx) => tx.toJSON()),
      hash: this.hash,
      signature: this.signature,
    };
  }

  /**
   * Deserialize from JSON.
   */
  static fromJSON(json: Record<string, unknown>): Block {
    const transactions = (json.transactions as Record<string, unknown>[]).map(
      (txJson) => Transaction.fromJSON(txJson)
    );
    const block = new Block(
      {
        index: json.index as number,
        timestamp: json.timestamp as number,
        previousHash: json.previousHash as string,
        merkleRoot: json.merkleRoot as string,
        stateRoot: json.stateRoot as string,
        validator: json.validator as string,
        chainId: json.chainId as number,
        gasLimit: BigInt(json.gasLimit as string),
        gasUsed: BigInt(json.gasUsed as string),
      },
      transactions,
    );
    block.hash = json.hash as string;
    block.signature = json.signature as string;
    return block;
  }

  /**
   * Create the genesis block.
   */
  static createGenesis(chainId: number, timestamp?: number): Block {
    return new Block(
      {
        index: 0,
        timestamp: timestamp ?? Date.now(),
        previousHash: '0'.repeat(64),
        merkleRoot: keccak256(''),
        stateRoot: keccak256(''),
        validator: '0x' + '0'.repeat(40),
        chainId,
        gasLimit: 30000000n,
        gasUsed: 0n,
      },
      [],
    );
  }
}
