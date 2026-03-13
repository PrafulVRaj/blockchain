export type KeyPrefix = 'block' | 'tx' | 'state' | 'meta' | 'code' | 'storage' | 'receipt';
/**
 * LevelDB wrapper for persistent blockchain storage.
 * Uses prefixed key spaces to separate blocks, state, txs, etc.
 */
export declare class Database {
    private db;
    private isOpen;
    constructor(dataDir: string);
    /**
     * Open the database.
     */
    open(): Promise<void>;
    /**
     * Close the database.
     */
    close(): Promise<void>;
    /**
     * Build a prefixed key.
     */
    private key;
    /**
     * Put a value into the database.
     */
    put(prefix: KeyPrefix, id: string, value: string): Promise<void>;
    /**
     * Get a value from the database.
     */
    get(prefix: KeyPrefix, id: string): Promise<string | null>;
    /**
     * Delete a value from the database.
     */
    del(prefix: KeyPrefix, id: string): Promise<void>;
    /**
     * Check if a key exists.
     */
    has(prefix: KeyPrefix, id: string): Promise<boolean>;
    /**
     * Batch write multiple operations atomically.
     */
    batch(operations: Array<{
        type: 'put' | 'del';
        prefix: KeyPrefix;
        id: string;
        value?: string;
    }>): Promise<void>;
    /**
     * Iterate over all entries with a given prefix.
     */
    iterate(prefix: KeyPrefix): AsyncGenerator<{
        key: string;
        value: string;
    }>;
    /**
     * Put a JSON-serializable object.
     */
    putJSON(prefix: KeyPrefix, id: string, value: unknown): Promise<void>;
    /**
     * Get and parse a JSON object.
     */
    getJSON<T = unknown>(prefix: KeyPrefix, id: string): Promise<T | null>;
}
//# sourceMappingURL=db.d.ts.map