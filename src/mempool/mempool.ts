import { Transaction } from '../core/transaction.js';

const MAX_MEMPOOL_SIZE = 5000;

interface MempoolEntry {
  transaction: Transaction;
  addedAt: number;
}

/**
 * Transaction pool (mempool) — holds pending transactions
 * ordered by gas price (highest first) with size limits and eviction.
 */
export class Mempool {
  private transactions: Map<string, MempoolEntry> = new Map(); // hash -> entry
  private maxSize: number;

  constructor(maxSize: number = MAX_MEMPOOL_SIZE) {
    this.maxSize = maxSize;
  }

  /**
   * Add a transaction to the mempool.
   */
  addTransaction(tx: Transaction): { added: boolean; error?: string } {
    // Reject duplicates
    if (this.transactions.has(tx.hash)) {
      return { added: false, error: 'Transaction already in mempool' };
    }

    // Basic validation
    const validation = tx.validate();
    if (!validation.valid) {
      return { added: false, error: validation.error };
    }

    // If mempool is full, check if this tx has higher gas price than the lowest
    if (this.transactions.size >= this.maxSize) {
      const lowest = this.getLowestGasPriceEntry();
      if (lowest && tx.gasPrice <= lowest.transaction.gasPrice) {
        return { added: false, error: 'Mempool full: gas price too low' };
      }
      // Evict the lowest
      if (lowest) {
        this.transactions.delete(lowest.transaction.hash);
      }
    }

    this.transactions.set(tx.hash, {
      transaction: tx,
      addedAt: Date.now(),
    });

    return { added: true };
  }

  /**
   * Get transactions sorted by gas price (highest first) for block inclusion.
   */
  getTransactionsForBlock(maxCount: number, maxGas: bigint): Transaction[] {
    const sorted = [...this.transactions.values()]
      .sort((a, b) => {
        const diff = b.transaction.gasPrice - a.transaction.gasPrice;
        if (diff > 0n) return 1;
        if (diff < 0n) return -1;
        return 0;
      });

    const result: Transaction[] = [];
    let gasUsed = 0n;

    for (const entry of sorted) {
      if (result.length >= maxCount) break;
      if (gasUsed + entry.transaction.gasLimit > maxGas) continue;

      result.push(entry.transaction);
      gasUsed += entry.transaction.gasLimit;
    }

    return result;
  }

  /**
   * Remove confirmed transactions (after block inclusion).
   */
  removeConfirmed(hashes: string[]): void {
    for (const hash of hashes) {
      this.transactions.delete(hash);
    }
  }

  /**
   * Remove a specific transaction.
   */
  removeTransaction(hash: string): boolean {
    return this.transactions.delete(hash);
  }

  /**
   * Get a specific transaction.
   */
  getTransaction(hash: string): Transaction | undefined {
    return this.transactions.get(hash)?.transaction;
  }

  /**
   * Check if a transaction exists in the mempool.
   */
  hasTransaction(hash: string): boolean {
    return this.transactions.has(hash);
  }

  /**
   * Get the current mempool size.
   */
  getSize(): number {
    return this.transactions.size;
  }

  /**
   * Get all pending transactions.
   */
  getPendingTransactions(): Transaction[] {
    return [...this.transactions.values()].map((e) => e.transaction);
  }

  /**
   * Get pending transactions for a specific address (sorted by nonce).
   */
  getTransactionsByAddress(address: string): Transaction[] {
    const addr = address.toLowerCase();
    return [...this.transactions.values()]
      .filter((e) => e.transaction.from.toLowerCase() === addr)
      .sort((a, b) => a.transaction.nonce - b.transaction.nonce)
      .map((e) => e.transaction);
  }

  /**
   * Find the entry with the lowest gas price.
   */
  private getLowestGasPriceEntry(): MempoolEntry | null {
    let lowest: MempoolEntry | null = null;
    for (const entry of this.transactions.values()) {
      if (!lowest || entry.transaction.gasPrice < lowest.transaction.gasPrice) {
        lowest = entry;
      }
    }
    return lowest;
  }

  /**
   * Remove stale transactions older than the given age (ms).
   */
  removeStale(maxAgeMs: number = 3600000): number {
    const now = Date.now();
    let removed = 0;
    for (const [hash, entry] of this.transactions) {
      if (now - entry.addedAt > maxAgeMs) {
        this.transactions.delete(hash);
        removed++;
      }
    }
    return removed;
  }

  /**
   * Clear all transactions.
   */
  clear(): void {
    this.transactions.clear();
  }
}
