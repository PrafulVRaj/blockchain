import { NetworkNode } from './node.js';
import { Block } from '../core/block.js';
import { Transaction } from '../core/transaction.js';
export declare const TOPIC_BLOCKS = "/chain/blocks/1.0.0";
export declare const TOPIC_TXS = "/chain/txs/1.0.0";
export interface GossipCallbacks {
    onBlock: (block: Block) => void;
    onTransaction: (tx: Transaction) => void;
}
/**
 * Handles GossipSub logic for broadcasting blocks and transactions.
 */
export declare class GossipManager {
    private network;
    private callbacks;
    constructor(network: NetworkNode, callbacks: GossipCallbacks);
    /**
     * Subscribe to network topics.
     */
    subscribe(): void;
    /**
     * Broadcast a newly minted block to the network.
     */
    broadcastBlock(block: Block): Promise<void>;
    /**
     * Broadcast a new transaction to the network.
     */
    broadcastTransaction(tx: Transaction): Promise<void>;
}
//# sourceMappingURL=gossip.d.ts.map