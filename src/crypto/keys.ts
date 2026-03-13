import elliptic from 'elliptic';
const EC = elliptic.ec;
import { keccak256, keccak256Buffer } from './hash.js';

const secp256k1 = new EC('secp256k1');

export interface KeyPair {
  privateKey: string;
  publicKey: string;
  address: string;
}

/**
 * Generate a new ECDSA key pair on secp256k1.
 */
export function generateKeyPair(): KeyPair {
  const keyPair = secp256k1.genKeyPair();
  const privateKey = keyPair.getPrivate('hex').padStart(64, '0');
  const publicKey = keyPair.getPublic(false, 'hex'); // uncompressed
  const address = publicKeyToAddress(publicKey);
  return { privateKey, publicKey, address };
}

/**
 * Derive Ethereum-style address from an uncompressed public key.
 * address = last 20 bytes of keccak256(publicKey without 04 prefix)
 */
export function publicKeyToAddress(publicKey: string): string {
  // Remove the '04' uncompressed key prefix if present
  const pubKeyNoPrefix = publicKey.startsWith('04') ? publicKey.slice(2) : publicKey;
  const hash = keccak256(Buffer.from(pubKeyNoPrefix, 'hex'));
  return '0x' + hash.slice(-40);
}

/**
 * Sign a message hash with a private key.
 * Returns DER-encoded signature as hex string + recovery byte.
 */
export function sign(messageHash: string, privateKey: string): string {
  const key = secp256k1.keyFromPrivate(privateKey, 'hex');
  const sig = key.sign(messageHash, 'hex', { canonical: true });
  const r = sig.r.toString('hex').padStart(64, '0');
  const s = sig.s.toString('hex').padStart(64, '0');
  const v = (sig.recoveryParam ?? 0).toString(16).padStart(2, '0');
  return r + s + v;
}

/**
 * Verify a signature against a message hash and public key.
 */
export function verify(messageHash: string, signature: string, publicKey: string): boolean {
  try {
    const r = signature.slice(0, 64);
    const s = signature.slice(64, 128);
    const key = secp256k1.keyFromPublic(publicKey, 'hex');
    return key.verify(messageHash, { r, s });
  } catch {
    return false;
  }
}

/**
 * Recover the public key from a signature and message hash.
 */
export function recoverPublicKey(messageHash: string, signature: string): string {
  const r = signature.slice(0, 64);
  const s = signature.slice(64, 128);
  const v = parseInt(signature.slice(128, 130), 16);
  const msgHashBuf = Buffer.from(messageHash, 'hex');
  const point = secp256k1.recoverPubKey(msgHashBuf, { r, s }, v);
  return point.encode('hex', false);
}

/**
 * Derive a key pair from an existing private key.
 */
export function keyPairFromPrivate(privateKey: string): KeyPair {
  const key = secp256k1.keyFromPrivate(privateKey, 'hex');
  const publicKey = key.getPublic(false, 'hex');
  const address = publicKeyToAddress(publicKey);
  return { privateKey, publicKey, address };
}
