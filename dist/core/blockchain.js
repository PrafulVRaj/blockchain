import { Block } from './block.js';
const DEFAULT_CONFIG = {
    chainId: 1337,
    maxBlockSize: 500,
    blockGasLimit: 30000000n,
};
/**
 * Core blockchain data structure managing the canonical chain.
 */
export class Blockchain {
    chain = [];
    blocksByHash = new Map();
    config;
    constructor(config = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }
    /**
     * Initialize the blockchain with a genesis block.
     */
    initializeGenesis(genesisBlock) {
        const genesis = genesisBlock ?? Block.createGenesis(this.config.chainId);
        this.chain = [genesis];
        this.blocksByHash.set(genesis.hash, genesis);
        return genesis;
    }
    /**
     * Add a validated block to the chain.
     */
    addBlock(block) {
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
    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }
    /**
     * Get block by hash.
     */
    getBlockByHash(hash) {
        return this.blocksByHash.get(hash);
    }
    /**
     * Get block by height (index).
     */
    getBlockByHeight(height) {
        if (height < 0 || height >= this.chain.length)
            return undefined;
        return this.chain[height];
    }
    /**
     * Get the current chain height.
     */
    getHeight() {
        return this.chain.length - 1;
    }
    /**
     * Get the total number of blocks.
     */
    getLength() {
        return this.chain.length;
    }
    /**
     * Validate the entire chain from genesis to head.
     */
    validateChain() {
        for (let i = 0; i < this.chain.length; i++) {
            const block = this.chain[i];
            const previousBlock = i > 0 ? this.chain[i - 1] : null;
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
    getBlockRange(startHeight, endHeight) {
        const start = Math.max(0, startHeight);
        const end = Math.min(this.chain.length - 1, endHeight);
        return this.chain.slice(start, end + 1);
    }
    /**
     * Check if a block hash exists in the chain.
     */
    hasBlock(hash) {
        return this.blocksByHash.has(hash);
    }
    /**
     * Get the chain ID.
     */
    getChainId() {
        return this.config.chainId;
    }
    /**
     * Handle a potential chain reorganization.
     * Returns true if reorganization was applied.
     */
    reorganize(newChain) {
        if (newChain.length === 0) {
            return { applied: false, error: 'Empty chain' };
        }
        // New chain must be longer than current chain
        if (newChain.length <= this.chain.length) {
            return { applied: false, error: 'New chain is not longer' };
        }
        // Validate the new chain entirely
        for (let i = 0; i < newChain.length; i++) {
            const block = newChain[i];
            const prevBlock = i > 0 ? newChain[i - 1] : null;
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
//# sourceMappingURL=blockchain.js.map