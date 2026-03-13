import { Transaction, TransactionType } from '../core/transaction.js';
import { Block } from '../core/block.js';
import { StateManager } from '../state/stateManager.js';
import { EVMEngine, EVMResult, EVMLog } from './evm.js';

export interface TransactionReceipt {
  transactionHash: string;
  blockHash: string;
  blockNumber: number;
  from: string;
  to: string;
  contractAddress?: string;
  gasUsed: bigint;
  status: boolean;
  logs: EVMLog[];
}

/**
 * Processes transactions through the state machine and EVM.
 * Handles transfers, staking, contract deployment, and contract calls.
 */
export class TransactionProcessor {
  private stateManager: StateManager;
  private evmEngine: EVMEngine;
  private receipts: Map<string, TransactionReceipt> = new Map();

  constructor(stateManager: StateManager, evmEngine: EVMEngine) {
    this.stateManager = stateManager;
    this.evmEngine = evmEngine;
  }

  /**
   * Process all transactions in a block.
   * Returns total gas used.
   */
  processBlock(block: Block): { totalGasUsed: bigint; receipts: TransactionReceipt[] } {
    let totalGasUsed = 0n;
    const blockReceipts: TransactionReceipt[] = [];

    this.stateManager.takeSnapshot();

    try {
      for (const tx of block.transactions) {
        const receipt = this.processTransaction(tx, block);
        totalGasUsed += receipt.gasUsed;
        blockReceipts.push(receipt);
        this.receipts.set(tx.hash, receipt);
      }

      this.stateManager.commit();
    } catch (error) {
      this.stateManager.revert();
      throw error;
    }

    return { totalGasUsed, receipts: blockReceipts };
  }

  /**
   * Process a single transaction.
   */
  processTransaction(tx: Transaction, block: Block): TransactionReceipt {
    const receipt: TransactionReceipt = {
      transactionHash: tx.hash,
      blockHash: block.hash,
      blockNumber: block.index,
      from: tx.from,
      to: tx.to,
      gasUsed: 0n,
      status: false,
      logs: [],
    };

    switch (tx.type) {
      case TransactionType.TRANSFER:
      case TransactionType.STAKE:
      case TransactionType.UNSTAKE: {
        const result = this.stateManager.applyTransaction(tx);
        receipt.gasUsed = result.gasUsed;
        receipt.status = result.success;
        break;
      }

      case TransactionType.CONTRACT_DEPLOY: {
        const fromAccount = this.stateManager.getAccount(tx.from);

        // Verify nonce
        if (tx.nonce !== fromAccount.nonce) {
          receipt.status = false;
          receipt.gasUsed = 21000n;
          break;
        }

        // Charge gas
        const gasCost = tx.gasLimit * tx.gasPrice;
        if (fromAccount.balance < tx.value + gasCost) {
          receipt.status = false;
          receipt.gasUsed = 21000n;
          break;
        }

        fromAccount.balance -= gasCost;
        fromAccount.nonce++;

        // Deploy via EVM
        const deployResult = this.evmEngine.deployContract(
          tx.from,
          tx.data,
          tx.value,
          tx.gasLimit,
        );

        receipt.gasUsed = deployResult.gasUsed;
        receipt.status = deployResult.success;
        receipt.logs = deployResult.logs;
        receipt.contractAddress = deployResult.contractAddress;

        // Refund unused gas
        const refund = (tx.gasLimit - deployResult.gasUsed) * tx.gasPrice;
        fromAccount.balance += refund;
        break;
      }

      case TransactionType.CONTRACT_CALL: {
        const callerAccount = this.stateManager.getAccount(tx.from);

        // Verify nonce
        if (tx.nonce !== callerAccount.nonce) {
          receipt.status = false;
          receipt.gasUsed = 21000n;
          break;
        }

        // Charge gas
        const callGasCost = tx.gasLimit * tx.gasPrice;
        if (callerAccount.balance < tx.value + callGasCost) {
          receipt.status = false;
          receipt.gasUsed = 21000n;
          break;
        }

        callerAccount.balance -= callGasCost;
        callerAccount.nonce++;

        // Execute via EVM
        const callResult = this.evmEngine.callContract(
          tx.from,
          tx.to,
          tx.data,
          tx.value,
          tx.gasLimit,
        );

        receipt.gasUsed = callResult.gasUsed;
        receipt.status = callResult.success;
        receipt.logs = callResult.logs;

        // Refund unused gas
        const callRefund = (tx.gasLimit - callResult.gasUsed) * tx.gasPrice;
        callerAccount.balance += callRefund;
        break;
      }
    }

    return receipt;
  }

  /**
   * Get a transaction receipt.
   */
  getReceipt(txHash: string): TransactionReceipt | undefined {
    return this.receipts.get(txHash);
  }

  /**
   * Get all receipts.
   */
  getAllReceipts(): TransactionReceipt[] {
    return [...this.receipts.values()];
  }
}
