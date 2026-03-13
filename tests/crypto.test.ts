import { sha256, doubleSha256, keccak256 } from '../src/crypto/hash.js';
import { generateKeyPair, sign, verify, recoverPublicKey, publicKeyToAddress } from '../src/crypto/keys.js';
import { buildMerkleTree, computeMerkleRoot, getMerkleProof, verifyMerkleProof } from '../src/crypto/merkle.js';

describe('Hash Functions', () => {
  it('should compute consistent sha256 hashes', () => {
    const hash1 = sha256('hello world');
    const hash2 = sha256('hello world');
    const hash3 = sha256('different');
    
    expect(hash1).toEqual(hash2);
    expect(hash1).not.toEqual(hash3);
    expect(hash1.length).toBe(64);
  });

  it('should compute consistent keccak256 hashes', () => {
    const hash1 = keccak256('hello world');
    const hash2 = keccak256('hello world');
    
    expect(hash1).toEqual(hash2);
    expect(hash1.length).toBe(64);
  });
});

describe('Keys and Signatures', () => {
  it('should generate valid key pairs', () => {
    const keyPair = generateKeyPair();
    
    expect(keyPair.privateKey).toBeDefined();
    expect(keyPair.publicKey).toBeDefined();
    expect(keyPair.address).toBeDefined();
    expect(keyPair.address.startsWith('0x')).toBe(true);
    expect(keyPair.address.length).toBe(42);
  });

  it('should correctly sign and verify messages', () => {
    const keyPair = generateKeyPair();
    const messageHash = sha256('test message');
    
    const signature = sign(messageHash, keyPair.privateKey);
    const isValid = verify(messageHash, signature, keyPair.publicKey);
    
    expect(isValid).toBe(true);
  });

  it('should reject invalid signatures', () => {
    const keyPair1 = generateKeyPair();
    const keyPair2 = generateKeyPair();
    const messageHash = sha256('test message');
    
    const signature = sign(messageHash, keyPair1.privateKey);
    const isValid = verify(messageHash, signature, keyPair2.publicKey);
    
    expect(isValid).toBe(false);
  });

  it('should correctly recover public key from signature', () => {
    const keyPair = generateKeyPair();
    const messageHash = sha256('test message');
    
    const signature = sign(messageHash, keyPair.privateKey);
    const recoveredPubKey = recoverPublicKey(messageHash, signature);
    const recoveredAddress = publicKeyToAddress(recoveredPubKey);
    
    expect(recoveredAddress).toEqual(keyPair.address);
  });
});

describe('Merkle Trees', () => {
  it('should build a valid Merkle tree from empty list', () => {
    const root = computeMerkleRoot([]);
    expect(root).toBeDefined();
  });

  it('should consistently compute Merkle roots', () => {
    const items = ['tx1', 'tx2', 'tx3', 'tx4'];
    const root1 = computeMerkleRoot(items);
    const root2 = computeMerkleRoot(items);
    
    expect(root1).toEqual(root2);
  });

  it('should generate and verify Merkle proofs', () => {
    const items = ['tx1', 'tx2', 'tx3', 'tx4', 'tx5'];
    const { root, layers } = buildMerkleTree(items);
    
    // Verify proof for tx3 (index 2)
    const proof = getMerkleProof(layers, 2);
    const targetHash = sha256('tx3');
    const isValid = verifyMerkleProof(targetHash, proof, root);
    
    expect(isValid).toBe(true);
  });

  it('should reject invalid Merkle proofs', () => {
    const items = ['tx1', 'tx2', 'tx3'];
    const { root, layers } = buildMerkleTree(items);
    
    const proof = getMerkleProof(layers, 0); // Proof for tx1
    const invalidTargetHash = sha256('tx2');
    
    const isValid = verifyMerkleProof(invalidTargetHash, proof, root);
    expect(isValid).toBe(false);
  });
});
