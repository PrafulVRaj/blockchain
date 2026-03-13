import { Block } from '../core/block.js';
export interface GenesisConfig {
    chainId: number;
    alloc: Record<string, {
        balance: string;
        code?: string;
        storage?: Record<string, string>;
    }>;
    validators: Array<{
        address: string;
        pubKey: string;
        stake: string;
    }>;
    timestamp: number;
}
/**
 * Configures the genesis parameters of the network.
 */
export declare const genesis: GenesisConfig;
/**
 * Validates and converts the genesis config into a Genesis Block.
 */
export declare function buildGenesisBlock(config: GenesisConfig): Block;
//# sourceMappingURL=genesis.d.ts.map