import * as bip39 from 'bip39';
import wallet from 'ethereumjs-wallet';
const { hdkey } = wallet;
import { keyPairFromPrivate, KeyPair } from '../crypto/keys.js';

/**
 * HD Wallet using BIP-39 and BIP-32 for Ethereum-like derivation.
 * Default Derivation Path: m/44'/60'/0'/0/index
 */
export class Wallet {
  private mnemonic: string;
  private seed: Buffer;
  private hdRoot: any;

  constructor(mnemonic?: string) {
    if (mnemonic) {
      if (!bip39.validateMnemonic(mnemonic)) {
        throw new Error('Invalid mnemonic phrase');
      }
      this.mnemonic = mnemonic;
    } else {
      this.mnemonic = bip39.generateMnemonic();
    }

    this.seed = bip39.mnemonicToSeedSync(this.mnemonic);
    this.hdRoot = hdkey.fromMasterSeed(this.seed);
  }

  /**
   * Derive an account at a specific index.
   */
  deriveAccount(index: number = 0): KeyPair {
    const path = `m/44'/60'/0'/0/${index}`;
    const wallet = this.hdRoot.derivePath(path).getWallet();
    const privateKey = wallet.getPrivateKeyString().replace('0x', '');
    return keyPairFromPrivate(privateKey);
  }

  /**
   * Get the mnemonic phrase for backup.
   */
  getMnemonic(): string {
    return this.mnemonic;
  }
}
