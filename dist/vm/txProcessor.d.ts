import { Transaction } from '../core/transaction.js';
import { Block } from '../core/block.js';
import { StateManager } from '../state/stateManager.js';
import { EVMEngine, EVMLog } from './evm.js';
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
export declare class TransactionProcessor {
    private stateManager;
    private evmEngine;
    private receipts;
    constructor(stateManager: StateManager, evmEngine: EVMEngine);
    /**
     * Process all transactions in a block.
     * Returns total gas used.
     */
    processBlock(block: Block): {
        totalGasUsed: bigint;
        receipts: TransactionReceipt[];
    };
    /**
     * Process a single transaction.
     */
    processTransaction(tx: Transaction, block: Block): TransactionReceipt;
    /**
     * Get a transaction receipt.
     */
    getReceipt(txHash: string): TransactionReceipt | undefined;
    /**
     * Get all receipts.
     */
    getAllReceipts(): TransactionReceipt[];
}
//# sourceMappingURL=txProcessor.d.ts.map