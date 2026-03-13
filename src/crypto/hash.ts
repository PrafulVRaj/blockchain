import { createHash } from 'crypto';
import keccak from 'keccak';
const createKeccakHash = (keccak as any).default || keccak;

/**
 * Compute SHA-256 hash of the given data.
 */
export function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

/**
 * Compute double SHA-256 (SHA-256 of SHA-256) — used for block hashes.
 */
export function doubleSha256(data: string | Buffer): string {
  const first = createHash('sha256').update(data).digest();
  return createHash('sha256').update(first).digest('hex');
}

/**
 * Compute Keccak-256 hash — used for addresses and state root.
 */
export function keccak256(data: string | Buffer): string {
  const input = typeof data === 'string' ? Buffer.from(data) : data;
  return createKeccakHash('keccak256').update(input).digest('hex');
}

/**
 * Compute Keccak-256 hash returning raw Buffer.
 */
export function keccak256Buffer(data: string | Buffer): Buffer {
  const input = typeof data === 'string' ? Buffer.from(data) : data;
  return createKeccakHash('keccak256').update(input).digest();
}
