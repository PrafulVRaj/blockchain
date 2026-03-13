import { createHash } from 'crypto';
import createKeccakHash from 'keccak';
/**
 * Compute SHA-256 hash of the given data.
 */
export function sha256(data) {
    return createHash('sha256').update(data).digest('hex');
}
/**
 * Compute double SHA-256 (SHA-256 of SHA-256) — used for block hashes.
 */
export function doubleSha256(data) {
    const first = createHash('sha256').update(data).digest();
    return createHash('sha256').update(first).digest('hex');
}
/**
 * Compute Keccak-256 hash — used for addresses and state root.
 */
export function keccak256(data) {
    const input = typeof data === 'string' ? Buffer.from(data) : data;
    return createKeccakHash('keccak256').update(input).digest('hex');
}
/**
 * Compute Keccak-256 hash returning raw Buffer.
 */
export function keccak256Buffer(data) {
    const input = typeof data === 'string' ? Buffer.from(data) : data;
    return createKeccakHash('keccak256').update(input).digest();
}
//# sourceMappingURL=hash.js.map