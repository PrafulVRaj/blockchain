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
export declare function buildMerkleTree(items: string[]): {
    root: string;
    layers: string[][];
};
/**
 * Compute the Merkle root from an array of data strings.
 */
export declare function computeMerkleRoot(items: string[]): string;
/**
 * Get a Merkle proof for an item at a given index.
 */
export declare function getMerkleProof(layers: string[][], index: number): MerkleProofItem[];
/**
 * Verify a Merkle proof against a root hash.
 */
export declare function verifyMerkleProof(itemHash: string, proof: MerkleProofItem[], root: string): boolean;
//# sourceMappingURL=merkle.d.ts.map