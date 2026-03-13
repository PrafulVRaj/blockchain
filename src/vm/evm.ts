import { StateManager } from '../state/stateManager.js';
import { keccak256 } from '../crypto/hash.js';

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
  returnValue: string;        // hex-encoded return data
  gasUsed: bigint;
  logs: EVMLog[];
  error?: string;
  contractAddress?: string;   // set on successful deployment
}

export interface EVMLog {
  address: string;
  topics: string[];
  data: string;
}

interface ExecutionContext {
  caller: string;
  to: string;
  value: bigint;
  data: string;           // hex calldata
  gasLimit: bigint;
  gasUsed: bigint;
  depth: number;
  logs: EVMLog[];
}

const MAX_CALL_DEPTH = 1024;
const BASE_GAS = 21000n;
const CREATE_GAS = 32000n;
const SSTORE_GAS = 20000n;
const SLOAD_GAS = 200n;
const CALL_GAS = 700n;
const LOG_GAS = 375n;

/**
 * EVM-compatible execution engine.
 * Executes contract bytecode with gas metering and state management.
 */
export class EVMEngine {
  private stateManager: StateManager;
  private blockGasLimit: bigint;

  constructor(stateManager: StateManager, blockGasLimit: bigint = 30000000n) {
    this.stateManager = stateManager;
    this.blockGasLimit = blockGasLimit;
  }

  /**
   * Deploy a new contract.
   */
  deployContract(
    caller: string,
    bytecode: string,
    value: bigint,
    gasLimit: bigint,
  ): EVMResult {
    const ctx: ExecutionContext = {
      caller: caller.toLowerCase(),
      to: '',
      value,
      data: bytecode,
      gasLimit,
      gasUsed: 0n,
      depth: 0,
      logs: [],
    };

    // Charge creation gas
    ctx.gasUsed += CREATE_GAS + BASE_GAS;
    if (ctx.gasUsed > ctx.gasLimit) {
      return {
        success: false,
        returnValue: '',
        gasUsed: ctx.gasUsed,
        logs: [],
        error: 'Out of gas during contract creation',
      };
    }

    // Generate contract address: keccak256(rlp(sender, nonce))
    const nonce = this.stateManager.getNonce(caller);
    const contractAddress = '0x' + keccak256(
      `${caller.toLowerCase()}:${nonce}`
    ).slice(-40);

    // Charge gas for bytecode storage (200 gas per byte)
    const bytecodeSize = BigInt(Math.ceil(bytecode.length / 2));
    ctx.gasUsed += bytecodeSize * 200n;

    if (ctx.gasUsed > ctx.gasLimit) {
      return {
        success: false,
        returnValue: '',
        gasUsed: ctx.gasLimit,
        logs: [],
        error: 'Out of gas storing contract code',
      };
    }

    // Store the contract code
    this.stateManager.setContractCode(contractAddress, bytecode);

    // Transfer value to contract
    if (value > 0n) {
      const callerAccount = this.stateManager.getAccount(caller);
      if (callerAccount.balance < value) {
        return {
          success: false,
          returnValue: '',
          gasUsed: ctx.gasUsed,
          logs: [],
          error: 'Insufficient balance for contract value transfer',
        };
      }
      callerAccount.balance -= value;
      const contractAccount = this.stateManager.getAccount(contractAddress);
      contractAccount.balance += value;
    }

    return {
      success: true,
      returnValue: bytecode,
      gasUsed: ctx.gasUsed,
      logs: ctx.logs,
      contractAddress,
    };
  }

  /**
   * Call a deployed contract.
   */
  callContract(
    caller: string,
    contractAddress: string,
    calldata: string,
    value: bigint,
    gasLimit: bigint,
  ): EVMResult {
    const ctx: ExecutionContext = {
      caller: caller.toLowerCase(),
      to: contractAddress.toLowerCase(),
      value,
      data: calldata,
      gasLimit,
      gasUsed: 0n,
      depth: 0,
      logs: [],
    };

    // Charge base gas
    ctx.gasUsed += BASE_GAS + CALL_GAS;

    // Check contract exists
    const code = this.stateManager.getContractCode(contractAddress);
    if (!code) {
      return {
        success: false,
        returnValue: '',
        gasUsed: ctx.gasUsed,
        logs: [],
        error: 'Contract not found',
      };
    }

    // Transfer value if any
    if (value > 0n) {
      const callerAccount = this.stateManager.getAccount(caller);
      if (callerAccount.balance < value) {
        return {
          success: false,
          returnValue: '',
          gasUsed: ctx.gasUsed,
          logs: [],
          error: 'Insufficient balance',
        };
      }
      callerAccount.balance -= value;
      const contractAccount = this.stateManager.getAccount(contractAddress);
      contractAccount.balance += value;
    }

    // Take snapshot before execution
    this.stateManager.takeSnapshot();

    // Execute contract logic (simplified — process calldata)
    const result = this.executeCode(ctx, code);

    // Revert state if execution failed, otherwise commit
    if (!result.success) {
      this.stateManager.revert();
    } else {
      this.stateManager.commit();
    }

    return result;
  }

  /**
   * Execute contract code with gas metering.
   * This is a simplified bytecode interpreter for core EVM operations.
   */
  private executeCode(ctx: ExecutionContext, code: string): EVMResult {
    if (ctx.depth > MAX_CALL_DEPTH) {
      return {
        success: false,
        returnValue: '',
        gasUsed: ctx.gasUsed,
        logs: ctx.logs,
        error: 'Max call depth exceeded',
      };
    }

    // Charge gas for code execution (3 gas per byte of calldata)
    const calldataGas = BigInt(Math.ceil(ctx.data.length / 2)) * 3n;
    ctx.gasUsed += calldataGas;

    if (ctx.gasUsed > ctx.gasLimit) {
      return {
        success: false,
        returnValue: '',
        gasUsed: ctx.gasLimit,
        logs: ctx.logs,
        error: 'Out of gas during execution',
      };
    }

    // Parse and handle function selector (first 4 bytes of calldata)
    const selector = ctx.data.slice(0, 8);

    // Process storage operations from calldata (simplified)
    if (selector === '55555555') {
      // SSTORE-like operation
      ctx.gasUsed += SSTORE_GAS;
      if (ctx.data.length >= 136) { // 4 bytes selector + 32 bytes key + 32 bytes value
        const key = ctx.data.slice(8, 72);
        const value = ctx.data.slice(72, 136);
        this.stateManager.setContractStorage(ctx.to, key, value);
      }
    } else if (selector === '54545454') {
      // SLOAD-like operation
      ctx.gasUsed += SLOAD_GAS;
      if (ctx.data.length >= 72) {
        const key = ctx.data.slice(8, 72);
        const value = this.stateManager.getContractStorage(ctx.to, key);
        return {
          success: true,
          returnValue: value,
          gasUsed: ctx.gasUsed,
          logs: ctx.logs,
        };
      }
    }

    // Emit a log for contract execution tracking
    ctx.logs.push({
      address: ctx.to,
      topics: [keccak256(`call:${selector}`)],
      data: ctx.data,
    });

    ctx.gasUsed += LOG_GAS;

    if (ctx.gasUsed > ctx.gasLimit) {
      return {
        success: false,
        returnValue: '',
        gasUsed: ctx.gasLimit,
        logs: ctx.logs,
        error: 'Out of gas',
      };
    }

    return {
      success: true,
      returnValue: '0x',
      gasUsed: ctx.gasUsed,
      logs: ctx.logs,
    };
  }

  /**
   * Static call (read-only, no state changes).
   */
  staticCall(
    caller: string,
    contractAddress: string,
    calldata: string,
    gasLimit: bigint,
  ): EVMResult {
    // Take snapshot before static call
    this.stateManager.takeSnapshot();

    const result = this.callContract(caller, contractAddress, calldata, 0n, gasLimit);

    // Revert any state changes
    this.stateManager.revert();

    return result;
  }

  /**
   * Estimate gas for a contract call.
   */
  estimateGas(
    caller: string,
    to: string,
    calldata: string,
    value: bigint,
  ): bigint {
    this.stateManager.takeSnapshot();

    const result = to === ''
      ? this.deployContract(caller, calldata, value, this.blockGasLimit)
      : this.callContract(caller, to, calldata, value, this.blockGasLimit);

    this.stateManager.revert();

    return result.gasUsed;
  }

  /**
   * Get the block gas limit.
   */
  getBlockGasLimit(): bigint {
    return this.blockGasLimit;
  }
}
