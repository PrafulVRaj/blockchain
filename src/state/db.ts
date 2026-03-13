import { Level } from 'level';
import path from 'path';

export type KeyPrefix = 'block' | 'tx' | 'state' | 'meta' | 'code' | 'storage' | 'receipt';

/**
 * LevelDB wrapper for persistent blockchain storage.
 * Uses prefixed key spaces to separate blocks, state, txs, etc.
 */
export class Database {
  private db: Level<string, string>;
  private isOpen: boolean = false;

  constructor(dataDir: string) {
    const dbPath = path.join(dataDir, 'chaindata');
    this.db = new Level(dbPath, { valueEncoding: 'utf8' });
  }

  /**
   * Open the database.
   */
  async open(): Promise<void> {
    if (!this.isOpen) {
      await this.db.open();
      this.isOpen = true;
    }
  }

  /**
   * Close the database.
   */
  async close(): Promise<void> {
    if (this.isOpen) {
      await this.db.close();
      this.isOpen = false;
    }
  }

  /**
   * Build a prefixed key.
   */
  private key(prefix: KeyPrefix, id: string): string {
    return `${prefix}:${id}`;
  }

  /**
   * Put a value into the database.
   */
  async put(prefix: KeyPrefix, id: string, value: string): Promise<void> {
    await this.db.put(this.key(prefix, id), value);
  }

  /**
   * Get a value from the database.
   */
  async get(prefix: KeyPrefix, id: string): Promise<string | null> {
    try {
      return await this.db.get(this.key(prefix, id));
    } catch (err: any) {
      if (err.code === 'LEVEL_NOT_FOUND') {
        return null;
      }
      throw err;
    }
  }

  /**
   * Delete a value from the database.
   */
  async del(prefix: KeyPrefix, id: string): Promise<void> {
    try {
      await this.db.del(this.key(prefix, id));
    } catch (err: any) {
      if (err.code === 'LEVEL_NOT_FOUND') return;
      throw err;
    }
  }

  /**
   * Check if a key exists.
   */
  async has(prefix: KeyPrefix, id: string): Promise<boolean> {
    const value = await this.get(prefix, id);
    return value !== null;
  }

  /**
   * Batch write multiple operations atomically.
   */
  async batch(
    operations: Array<{
      type: 'put' | 'del';
      prefix: KeyPrefix;
      id: string;
      value?: string;
    }>
  ): Promise<void> {
    const batch = this.db.batch();
    for (const op of operations) {
      const k = this.key(op.prefix, op.id);
      if (op.type === 'put' && op.value !== undefined) {
        batch.put(k, op.value);
      } else if (op.type === 'del') {
        batch.del(k);
      }
    }
    await batch.write();
  }

  /**
   * Iterate over all entries with a given prefix.
   */
  async *iterate(prefix: KeyPrefix): AsyncGenerator<{ key: string; value: string }> {
    const prefixStr = `${prefix}:`;
    for await (const [key, value] of this.db.iterator({
      gte: prefixStr,
      lte: prefixStr + '\xff',
    })) {
      yield { key: key.slice(prefixStr.length), value };
    }
  }

  /**
   * Put a JSON-serializable object.
   */
  async putJSON(prefix: KeyPrefix, id: string, value: unknown): Promise<void> {
    await this.put(prefix, id, JSON.stringify(value, (_key, val) =>
      typeof val === 'bigint' ? val.toString() + 'n' : val
    ));
  }

  /**
   * Get and parse a JSON object.
   */
  async getJSON<T = unknown>(prefix: KeyPrefix, id: string): Promise<T | null> {
    const raw = await this.get(prefix, id);
    if (raw === null) return null;
    return JSON.parse(raw, (_key, val) => {
      if (typeof val === 'string' && /^\d+n$/.test(val)) {
        return BigInt(val.slice(0, -1));
      }
      return val;
    }) as T;
  }
}
