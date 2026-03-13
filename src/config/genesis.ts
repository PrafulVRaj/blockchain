import { Block } from '../core/block.js';

export interface GenesisConfig {
  chainId: number;
  alloc: Record<string, { balance: string; code?: string; storage?: Record<string, string> }>;
  validators: Array<{ address: string; pubKey: string; stake: string }>;
  timestamp: number;
}

/**
 * Configures the genesis parameters of the network.
 */
export const genesis: GenesisConfig = {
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
      stake: '1000000000000000000000',  // 1000 tokens staked
    },
  ],
};

/**
 * Validates and converts the genesis config into a Genesis Block.
 */
export function buildGenesisBlock(config: GenesisConfig): Block {
   const block = Block.createGenesis(config.chainId, config.timestamp);
   // Note: The actual state allocation happens during StateManager initialization
   // when it creates the genesis state root from `alloc` and `validators`.
   return block;
}
