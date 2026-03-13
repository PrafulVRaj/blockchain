import { sha256 } from './hash.js';

/**
 * Represents a node in the Merkle tree.
 */
export interface MerkleProofItem {
  hash: string;
  position: 'left' | 'right';
}

/**
 * Build a Merkle tree from a list of data items.
 * Returns the root hash and the full tree layers.
 */
export function buildMerkleTree(items: string[]): { root: string; layers: string[][] } {
  if (items.length === 0) {
    return { root: sha256(''), layers: [[sha256('')]] };
  }

  // Leaf layer: hash each item
  let layer: string[] = items.map((item) => sha256(item));
  const layers: string[][] = [layer];

  // Build tree upward
  while (layer.length > 1) {
    const nextLayer: string[] = [];
    for (let i = 0; i < layer.length; i += 2) {
      const left = layer[i]!;
      const right = layer[i + 1] ?? left; // duplicate last if odd
      nextLayer.push(sha256(left + right));
    }
    layer = nextLayer;
    layers.push(layer);
  }

  return { root: layer[0]!, layers };
}

/**
 * Compute the Merkle root from an array of data strings.
 */
export function computeMerkleRoot(items: string[]): string {
  return buildMerkleTree(items).root;
}

/**
 * Get a Merkle proof for an item at a given index.
 */
export function getMerkleProof(layers: string[][], index: number): MerkleProofItem[] {
  const proof: MerkleProofItem[] = [];
  let currentIndex = index;

  for (let i = 0; i < layers.length - 1; i++) {
    const layer = layers[i]!;
    const isRight = currentIndex % 2 === 1;
    const siblingIndex = isRight ? currentIndex - 1 : currentIndex + 1;

    if (siblingIndex < layer.length) {
      proof.push({
        hash: layer[siblingIndex]!,
        position: isRight ? 'left' : 'right',
      });
    }

    currentIndex = Math.floor(currentIndex / 2);
  }

  return proof;
}

/**
 * Verify a Merkle proof against a root hash.
 */
export function verifyMerkleProof(
  itemHash: string,
  proof: MerkleProofItem[],
  root: string
): boolean {
  let currentHash = itemHash;

  for (const item of proof) {
    if (item.position === 'left') {
      currentHash = sha256(item.hash + currentHash);
    } else {
      currentHash = sha256(currentHash + item.hash);
    }
  }

  return currentHash === root;
}
