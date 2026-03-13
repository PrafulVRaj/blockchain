import { Blockchain } from '../core/blockchain.js';
import { StateManager } from '../state/stateManager.js';
import { Mempool } from '../mempool/mempool.js';
import { EVMEngine } from '../vm/evm.js';
import { TransactionProcessor } from '../vm/txProcessor.js';
import { ProofOfStake } from '../consensus/pos.js';
export declare class RpcServer {
    private app;
    private port;
    private host;
    private blockchain;
    private stateManager;
    private mempool;
    private evmEngine;
    private txProcessor;
    private consensus;
    constructor(port: number, host: string, blockchain: Blockchain, stateManager: StateManager, mempool: Mempool, evmEngine: EVMEngine, txProcessor: TransactionProcessor, consensus: ProofOfStake);
    private setupRoutes;
    private handleMethod;
    start(): Promise<void>;
    stop(): Promise<void>;
}
//# sourceMappingURL=rpc.d.ts.map