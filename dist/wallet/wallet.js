import * as bip39 from 'bip39';
import { hdkey } from 'ethereumjs-wallet';
import { keyPairFromPrivate } from '../crypto/keys.js';
/**
 * HD Wallet using BIP-39 and BIP-32 for Ethereum-like derivation.
 * Default Derivation Path: m/44'/60'/0'/0/index
 */
export class Wallet {
    mnemonic;
    seed;
    hdRoot;
    constructor(mnemonic) {
        if (mnemonic) {
            if (!bip39.validateMnemonic(mnemonic)) {
                throw new Error('Invalid mnemonic phrase');
            }
            this.mnemonic = mnemonic;
        }
        else {
            this.mnemonic = bip39.generateMnemonic();
        }
        this.seed = bip39.mnemonicToSeedSync(this.mnemonic);
        this.hdRoot = hdkey.fromMasterSeed(this.seed);
    }
    /**
     * Derive an account at a specific index.
     */
    deriveAccount(index = 0) {
        const path = `m/44'/60'/0'/0/${index}`;
        const wallet = this.hdRoot.derivePath(path).getWallet();
        const privateKey = wallet.getPrivateKeyString().replace('0x', '');
        return keyPairFromPrivate(privateKey);
    }
    /**
     * Get the mnemonic phrase for backup.
     */
    getMnemonic() {
        return this.mnemonic;
    }
}
//# sourceMappingURL=wallet.js.map