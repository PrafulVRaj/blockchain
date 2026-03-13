import { Block } from './block.js';
export interface BlockchainConfig {
    chainId: number;
    maxBlockSize: number;
    blockGasLimit: bigint;
}
/**
 * Core blockchain data structure managing the canonical chain.
 */
export declare class Blockchain {
    private chain;
    private blocksByHash;
    config: BlockchainConfig;
    constructor(config?: Partial<BlockchainConfig>);
    /**
     * Initialize the blockchain with a genesis block.
     */
    initializeGenesis(genesisBlock?: Block): Block;
    /**
     * Add a validated block to the chain.
     */
    addBlock(block: Block): {
        success: boolean;
        error?: string;
    };
    /**
     * Get the latest (head) block.
     */
    getLatestBlock(): Block;
    /**
     * Get block by hash.
     */
    getBlockByHash(hash: string): Block | undefined;
    /**
     * Get block by height (index).
     */
    getBlockByHeight(height: number): Block | undefined;
    /**
     * Get the current chain height.
     */
    getHeight(): number;
    /**
     * Get the total number of blocks.
     */
    getLength(): number;
    /**
     * Validate the entire chain from genesis to head.
     */
    validateChain(): {
        valid: boolean;
        invalidAtHeight?: number;
        error?: string;
    };
    /**
     * Get blocks in a range (for syncing).
     */
    getBlockRange(startHeight: number, endHeight: number): Block[];
    /**
     * Check if a block hash exists in the chain.
     */
    hasBlock(hash: string): boolean;
    /**
     * Get the chain ID.
     */
    getChainId(): number;
    /**
     * Handle a potential chain reorganization.
     * Returns true if reorganization was applied.
     */
    reorganize(newChain: Block[]): {
        applied: boolean;
        error?: string;
    };
}
//# sourceMappingURL=blockchain.d.ts.map