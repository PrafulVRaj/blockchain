/**
 * Account state representation in the blockchain.
 */
export class Account {
  public address: string;
  public balance: bigint;
  public nonce: number;
  public stakeAmount: bigint;
  public codeHash: string;      // keccak256 of contract code (empty if EOA)
  public storageRoot: string;   // root hash of contract storage trie

  constructor(
    address: string,
    balance: bigint = 0n,
    nonce: number = 0,
    stakeAmount: bigint = 0n,
    codeHash: string = '',
    storageRoot: string = '',
  ) {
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
  isContract(): boolean {
    return this.codeHash !== '' && this.codeHash !== '0x';
  }

  /**
   * Clone the account for state snapshots.
   */
  clone(): Account {
    return new Account(
      this.address,
      this.balance,
      this.nonce,
      this.stakeAmount,
      this.codeHash,
      this.storageRoot,
    );
  }

  /**
   * Serialize to JSON.
   */
  toJSON(): Record<string, unknown> {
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
  static fromJSON(json: Record<string, unknown>): Account {
    return new Account(
      json.address as string,
      BigInt(json.balance as string),
      json.nonce as number,
      BigInt(json.stakeAmount as string),
      json.codeHash as string,
      json.storageRoot as string,
    );
  }
}
