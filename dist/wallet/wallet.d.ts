import { KeyPair } from '../crypto/keys.js';
/**
 * HD Wallet using BIP-39 and BIP-32 for Ethereum-like derivation.
 * Default Derivation Path: m/44'/60'/0'/0/index
 */
export declare class Wallet {
    private mnemonic;
    private seed;
    private hdRoot;
    constructor(mnemonic?: string);
    /**
     * Derive an account at a specific index.
     */
    deriveAccount(index?: number): KeyPair;
    /**
     * Get the mnemonic phrase for backup.
     */
    getMnemonic(): string;
}
//# sourceMappingURL=wallet.d.ts.map