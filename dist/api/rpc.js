import Fastify from 'fastify';
import { Transaction } from '../core/transaction.js';
export class RpcServer {
    app;
    port;
    host;
    blockchain;
    stateManager;
    mempool;
    evmEngine;
    txProcessor;
    consensus;
    constructor(port, host, blockchain, stateManager, mempool, evmEngine, txProcessor, consensus) {
        this.port = port;
        this.host = host;
        this.blockchain = blockchain;
        this.stateManager = stateManager;
        this.mempool = mempool;
        this.evmEngine = evmEngine;
        this.txProcessor = txProcessor;
        this.consensus = consensus;
        this.app = Fastify({ logger: false });
        this.setupRoutes();
    }
    setupRoutes() {
        this.app.post('/', async (request, reply) => {
            const req = request.body;
            if (!req.jsonrpc || req.jsonrpc !== '2.0' || !req.method) {
                return reply.status(400).send({
                    jsonrpc: '2.0',
                    error: { code: -32600, message: 'Invalid Request' },
                    id: req.id || null,
                });
            }
            try {
                const result = await this.handleMethod(req.method, req.params || []);
                return reply.send({ jsonrpc: '2.0', result, id: req.id });
            }
            catch (err) {
                return reply.status(500).send({
                    jsonrpc: '2.0',
                    error: { code: -32000, message: err.message || 'Server error' },
                    id: req.id,
                });
            }
        });
    }
    async handleMethod(method, params) {
        switch (method) {
            // --- Chain / Block Methods ---
            case 'chain_getLatestBlock': {
                const block = this.blockchain.getLatestBlock();
                return block.toJSON();
            }
            case 'chain_getBlockByNumber': {
                const height = Number(params[0]);
                const block = this.blockchain.getBlockByHeight(height);
                return block ? block.toJSON() : null;
            }
            case 'chain_getBlockByHash': {
                const hash = String(params[0]);
                const block = this.blockchain.getBlockByHash(hash);
                return block ? block.toJSON() : null;
            }
            // --- State Methods ---
            case 'state_getBalance': {
                const address = String(params[0]);
                return this.stateManager.getBalance(address).toString();
            }
            case 'state_getNonce': {
                const address = String(params[0]);
                return this.stateManager.getNonce(address);
            }
            case 'state_getStorage': {
                const address = String(params[0]);
                const key = String(params[1]);
                return this.stateManager.getContractStorage(address, key);
            }
            case 'state_getCode': {
                const address = String(params[0]);
                return this.stateManager.getContractCode(address) || '0x';
            }
            // --- Transaction Methods ---
            case 'tx_sendTransaction': {
                // Param is a signed transaction object
                const txData = params[0];
                const tx = Transaction.fromJSON(txData);
                const { added, error } = this.mempool.addTransaction(tx);
                if (!added)
                    throw new Error(error);
                return tx.hash;
            }
            case 'tx_getTransaction': {
                const hash = String(params[0]);
                // Search in mempool first
                let tx = this.mempool.getTransaction(hash);
                if (tx)
                    return { ...tx.toJSON(), status: 'pending' };
                // Then check blockchain (receipts)
                const receipt = this.txProcessor.getReceipt(hash);
                if (receipt) {
                    const block = this.blockchain.getBlockByHash(receipt.blockHash);
                    const foundTx = block?.transactions.find(t => t.hash === hash);
                    if (foundTx) {
                        return { ...foundTx.toJSON(), receipt, status: 'confirmed' };
                    }
                }
                return null;
            }
            // --- Smart Contract (EVM) Methods ---
            case 'eth_call': {
                const callObj = params[0];
                const result = this.evmEngine.staticCall(callObj.from || '0x' + '0'.repeat(40), callObj.to, callObj.data || '0x', BigInt(callObj.gas || this.evmEngine.getBlockGasLimit()));
                if (!result.success)
                    throw new Error(result.error);
                return result.returnValue;
            }
            case 'eth_estimateGas': {
                const callObj = params[0];
                const gasLimit = this.evmEngine.estimateGas(callObj.from || '0x' + '0'.repeat(40), callObj.to || '', callObj.data || '0x', BigInt(callObj.value || 0));
                return gasLimit.toString();
            }
            // --- Consensus Methods ---
            case 'validator_getValidators': {
                return this.consensus.getAllValidators().map(v => v.toJSON());
            }
            case 'validator_getCurrentEpoch': {
                return this.consensus.getCurrentEpochNumber();
            }
            // --- Network Methods ---
            case 'net_version': {
                return this.blockchain.getChainId().toString();
            }
            default:
                throw new Error(`Method ${method} not supported`);
        }
    }
    async start() {
        try {
            await this.app.listen({ port: this.port, host: this.host });
            console.log(`[RPC] JSON-RPC server listening on http://${this.host}:${this.port}`);
        }
        catch (err) {
            this.app.log.error(err);
            process.exit(1);
        }
    }
    async stop() {
        await this.app.close();
    }
}
//# sourceMappingURL=rpc.js.map