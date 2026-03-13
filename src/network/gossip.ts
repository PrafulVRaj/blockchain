import { NetworkNode } from './node.js';
import { Block } from '../core/block.js';
import { Transaction } from '../core/transaction.js';

export const TOPIC_BLOCKS = '/chain/blocks/1.0.0';
export const TOPIC_TXS = '/chain/txs/1.0.0';

export interface GossipCallbacks {
  onBlock: (block: Block) => void;
  onTransaction: (tx: Transaction) => void;
}

/**
 * Handles GossipSub logic for broadcasting blocks and transactions.
 */
export class GossipManager {
  private network: NetworkNode;
  private callbacks: GossipCallbacks;

  constructor(network: NetworkNode, callbacks: GossipCallbacks) {
    this.network = network;
    this.callbacks = callbacks;
  }

  /**
   * Subscribe to network topics.
   */
  subscribe(): void {
    if (!this.network.isStarted()) return;

    const pubsub = this.network.node.services.pubsub as any;

    pubsub.subscribe(TOPIC_BLOCKS);
    pubsub.subscribe(TOPIC_TXS);

    pubsub.addEventListener('message', (evt: any) => {
      const topic = evt.detail.topic;
      const data = new TextDecoder().decode(evt.detail.data);

      try {
        if (topic === TOPIC_BLOCKS) {
          const blockJson = JSON.parse(data);
          const block = Block.fromJSON(blockJson);
          this.callbacks.onBlock(block);
        } else if (topic === TOPIC_TXS) {
          const txJson = JSON.parse(data);
          const tx = Transaction.fromJSON(txJson);
          this.callbacks.onTransaction(tx);
        }
      } catch (err: any) {
        console.warn(`[GOSSIP] Failed to process message on topic ${topic}: ${err.message}`);
      }
    });

    console.log('[GOSSIP] Subscribed to block and tx topics');
  }

  /**
   * Broadcast a newly minted block to the network.
   */
  async broadcastBlock(block: Block): Promise<void> {
    if (!this.network.isStarted()) return;
    try {
      const data = new TextEncoder().encode(JSON.stringify(block.toJSON()));
      const pubsub = this.network.node.services.pubsub as any;
      await pubsub.publish(TOPIC_BLOCKS, data);
      console.log(`[GOSSIP] Broadcasted block ${block.index} (${block.hash.slice(0, 10)}...)`);
    } catch (err: any) {
      console.error('[GOSSIP] Failed to broadcast block:', err.message);
    }
  }

  /**
   * Broadcast a new transaction to the network.
   */
  async broadcastTransaction(tx: Transaction): Promise<void> {
    if (!this.network.isStarted()) return;
    try {
      const data = new TextEncoder().encode(JSON.stringify(tx.toJSON()));
      const pubsub = this.network.node.services.pubsub as any;
      await pubsub.publish(TOPIC_TXS, data);
      console.log(`[GOSSIP] Broadcasted tx ${tx.hash.slice(0, 10)}...`);
    } catch (err: any) {
      console.error('[GOSSIP] Failed to broadcast transaction:', err.message);
    }
  }
}
