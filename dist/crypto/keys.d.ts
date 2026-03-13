export interface KeyPair {
    privateKey: string;
    publicKey: string;
    address: string;
}
/**
 * Generate a new ECDSA key pair on secp256k1.
 */
export declare function generateKeyPair(): KeyPair;
/**
 * Derive Ethereum-style address from an uncompressed public key.
 * address = last 20 bytes of keccak256(publicKey without 04 prefix)
 */
export declare function publicKeyToAddress(publicKey: string): string;
/**
 * Sign a message hash with a private key.
 * Returns DER-encoded signature as hex string + recovery byte.
 */
export declare function sign(messageHash: string, privateKey: string): string;
/**
 * Verify a signature against a message hash and public key.
 */
export declare function verify(messageHash: string, signature: string, publicKey: string): boolean;
/**
 * Recover the public key from a signature and message hash.
 */
export declare function recoverPublicKey(messageHash: string, signature: string): string;
/**
 * Derive a key pair from an existing private key.
 */
export declare function keyPairFromPrivate(privateKey: string): KeyPair;
//# sourceMappingURL=keys.d.ts.map