import { StateManager } from '../state/stateManager.js';
import { Account } from '../state/account.js';

/**
 * Bridges our StateManager to the EVM's state interface requirements.
 * Allows the EVM engine to read/write accounts and storage
 * through our LevelDB-backed state.
 */
export class EVMStateInterface {
  private stateManager: StateManager;

  constructor(stateManager: StateManager) {
    this.stateManager = stateManager;
  }

  /**
   * Get account balance.
   */
  getBalance(address: string): bigint {
    return this.stateManager.getBalance(address);
  }

  /**
   * Set account balance.
   */
  setBalance(address: string, balance: bigint): void {
    const account = this.stateManager.getAccount(address);
    account.balance = balance;
  }

  /**
   * Get account nonce.
   */
  getNonce(address: string): number {
    return this.stateManager.getNonce(address);
  }

  /**
   * Set account nonce.
   */
  setNonce(address: string, nonce: number): void {
    const account = this.stateManager.getAccount(address);
    account.nonce = nonce;
  }

  /**
   * Get contract code.
   */
  getCode(address: string): string | undefined {
    return this.stateManager.getContractCode(address);
  }

  /**
   * Set contract code.
   */
  setCode(address: string, code: string): void {
    this.stateManager.setContractCode(address, code);
  }

  /**
   * Get storage value.
   */
  getStorage(address: string, key: string): string {
    return this.stateManager.getContractStorage(address, key);
  }

  /**
   * Set storage value.
   */
  setStorage(address: string, key: string, value: string): void {
    this.stateManager.setContractStorage(address, key, value);
  }

  /**
   * Check if an account is a contract.
   */
  isContract(address: string): boolean {
    return this.stateManager.getAccount(address).isContract();
  }

  /**
   * Check if an account exists.
   */
  accountExists(address: string): boolean {
    const account = this.stateManager.getAccount(address);
    return account.balance > 0n || account.nonce > 0 || account.isContract();
  }

  /**
   * Take state snapshot.
   */
  snapshot(): void {
    this.stateManager.takeSnapshot();
  }

  /**
   * Revert to last snapshot.
   */
  revert(): void {
    this.stateManager.revert();
  }

  /**
   * Commit current state.
   */
  commit(): void {
    this.stateManager.commit();
  }
}
