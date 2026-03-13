import { Block } from './block.js';
import { Transaction } from './transaction.js';

export interface BlockchainConfig {
  chainId: number;
  maxBlockSize: number;        // Max transactions per block
  blockGasLimit: bigint;       // Max gas per block
}

const DEFAULT_CONFIG: BlockchainConfig = {
  chainId: 1337,
  maxBlockSize: 500,
  blockGasLimit: 30000000n,
};

/**
 * Core blockchain data structure managing the canonical chain.
 */
export class Blockchain {
  private chain: Block[] = [];
  private blocksByHash: Map<string, Block> = new Map();
  public config: BlockchainConfig;

  constructor(config: Partial<BlockchainConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Initialize the blockchain with a genesis block.
   */
  initializeGenesis(genesisBlock?: Block): Block {
    const genesis = genesisBlock ?? Block.createGenesis(this.config.chainId);
    this.chain = [genesis];
    this.blocksByHash.set(genesis.hash, genesis);
    return genesis;
  }

  /**
   * Add a validated block to the chain.
   */
  addBlock(block: Block): { success: boolean; error?: string } {
    const previousBlock = this.getLatestBlock();

    const validation = block.validate(previousBlock);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Verify block signature (skip for genesis)
    if (block.index > 0 && !block.verifySignature()) {
      return { success: false, error: 'Invalid block signature' };
    }

    // Verify gas limit
    if (block.gasLimit > this.config.blockGasLimit) {
      return { success: false, error: 'Block gas limit exceeds chain limit' };
    }

    // Verify transaction count
    if (block.transactions.length > this.config.maxBlockSize) {
      return { success: false, error: 'Too many transactions in block' };
    }

    this.chain.push(block);
    this.blocksByHash.set(block.hash, block);

    return { success: true };
  }

  /**
   * Get the latest (head) block.
   */
  getLatestBlock(): Block {
    return this.chain[this.chain.length - 1]!;
  }

  /**
   * Get block by hash.
   */
  getBlockByHash(hash: string): Block | undefined {
    return this.blocksByHash.get(hash);
  }

  /**
   * Get block by height (index).
   */
  getBlockByHeight(height: number): Block | undefined {
    if (height < 0 || height >= this.chain.length) return undefined;
    return this.chain[height];
  }

  /**
   * Get the current chain height.
   */
  getHeight(): number {
    return this.chain.length - 1;
  }

  /**
   * Get the total number of blocks.
   */
  getLength(): number {
    return this.chain.length;
  }

  /**
   * Validate the entire chain from genesis to head.
   */
  validateChain(): { valid: boolean; invalidAtHeight?: number; error?: string } {
    for (let i = 0; i < this.chain.length; i++) {
      const block = this.chain[i]!;
      const previousBlock = i > 0 ? this.chain[i - 1]! : null;

      const validation = block.validate(previousBlock);
      if (!validation.valid) {
        return { valid: false, invalidAtHeight: i, error: validation.error };
      }

      // Verify hash integrity
      if (block.hash !== block.computeHash()) {
        return { valid: false, invalidAtHeight: i, error: 'Hash mismatch at block ' + i };
      }
    }

    return { valid: true };
  }

  /**
   * Get blocks in a range (for syncing).
   */
  getBlockRange(startHeight: number, endHeight: number): Block[] {
    const start = Math.max(0, startHeight);
    const end = Math.min(this.chain.length - 1, endHeight);
    return this.chain.slice(start, end + 1);
  }

  /**
   * Check if a block hash exists in the chain.
   */
  hasBlock(hash: string): boolean {
    return this.blocksByHash.has(hash);
  }

  /**
   * Get the chain ID.
   */
  getChainId(): number {
    return this.config.chainId;
  }

  /**
   * Handle a potential chain reorganization.
   * Returns true if reorganization was applied.
   */
  reorganize(newChain: Block[]): { applied: boolean; error?: string } {
    if (newChain.length === 0) {
      return { applied: false, error: 'Empty chain' };
    }

    // New chain must be longer than current chain
    if (newChain.length <= this.chain.length) {
      return { applied: false, error: 'New chain is not longer' };
    }

    // Validate the new chain entirely
    for (let i = 0; i < newChain.length; i++) {
      const block = newChain[i]!;
      const prevBlock = i > 0 ? newChain[i - 1]! : null;
      const validation = block.validate(prevBlock);
      if (!validation.valid) {
        return { applied: false, error: `Invalid block at height ${i}: ${validation.error}` };
      }
    }

    // Apply reorganization
    this.chain = [...newChain];
    this.blocksByHash.clear();
    for (const block of this.chain) {
      this.blocksByHash.set(block.hash, block);
    }

    return { applied: true };
  }
}
