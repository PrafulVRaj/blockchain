/**
 * Compute SHA-256 hash of the given data.
 */
export declare function sha256(data: string | Buffer): string;
/**
 * Compute double SHA-256 (SHA-256 of SHA-256) — used for block hashes.
 */
export declare function doubleSha256(data: string | Buffer): string;
/**
 * Compute Keccak-256 hash — used for addresses and state root.
 */
export declare function keccak256(data: string | Buffer): string;
/**
 * Compute Keccak-256 hash returning raw Buffer.
 */
export declare function keccak256Buffer(data: string | Buffer): Buffer;
//# sourceMappingURL=hash.d.ts.map