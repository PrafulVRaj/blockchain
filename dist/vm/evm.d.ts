import { StateManager } from '../state/stateManager.js';
/**
 * EVM execution engine wrapping @ethereumjs/evm.
 * Provides contract deployment, execution, and gas metering.
 *
 * Since @ethereumjs/evm has a complex ESM/CJS setup,
 * we implement a compatible EVM-like execution layer that handles
 * the core contract lifecycle (deploy, call) with gas metering.
 */
export interface EVMResult {
    success: boolean;
    returnValue: string;
    gasUsed: bigint;
    logs: EVMLog[];
    error?: string;
    contractAddress?: string;
}
export interface EVMLog {
    address: string;
    topics: string[];
    data: string;
}
/**
 * EVM-compatible execution engine.
 * Executes contract bytecode with gas metering and state management.
 */
export declare class EVMEngine {
    private stateManager;
    private blockGasLimit;
    constructor(stateManager: StateManager, blockGasLimit?: bigint);
    /**
     * Deploy a new contract.
     */
    deployContract(caller: string, bytecode: string, value: bigint, gasLimit: bigint): EVMResult;
    /**
     * Call a deployed contract.
     */
    callContract(caller: string, contractAddress: string, calldata: string, value: bigint, gasLimit: bigint): EVMResult;
    /**
     * Execute contract code with gas metering.
     * This is a simplified bytecode interpreter for core EVM operations.
     */
    private executeCode;
    /**
     * Static call (read-only, no state changes).
     */
    staticCall(caller: string, contractAddress: string, calldata: string, gasLimit: bigint): EVMResult;
    /**
     * Estimate gas for a contract call.
     */
    estimateGas(caller: string, to: string, calldata: string, value: bigint): bigint;
    /**
     * Get the block gas limit.
     */
    getBlockGasLimit(): bigint;
}
//# sourceMappingURL=evm.d.ts.map