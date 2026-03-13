import { Block } from '../core/block.js';
/**
 * Configures the genesis parameters of the network.
 */
export const genesis = {
    chainId: 1337,
    timestamp: 1700000000000,
    alloc: {
        // Faucet / genesis allocations (addresses without 0x)
        '0000000000000000000000000000000000000001': {
            balance: '1000000000000000000000000', // 1,000,000 tokens
        },
    },
    validators: [
        // Initial validator set (to bootstrap PoS)
        {
            address: '0000000000000000000000000000000000000001',
            pubKey: '04...pubkey_hex_here', // Placeholder
            stake: '1000000000000000000000', // 1000 tokens staked
        },
    ],
};
/**
 * Validates and converts the genesis config into a Genesis Block.
 */
export function buildGenesisBlock(config) {
    const block = Block.createGenesis(config.chainId, config.timestamp);
    // Note: The actual state allocation happens during StateManager initialization
    // when it creates the genesis state root from `alloc` and `validators`.
    return block;
}
//# sourceMappingURL=genesis.js.map