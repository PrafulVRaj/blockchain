import dotenv from 'dotenv';
import { NetworkNode, GossipManager } from './network/index.js';
import { Blockchain } from './core/index.js';
import { Database, StateManager } from './state/index.js';
import { ProofOfStake } from './consensus/index.js';
import { Mempool } from './mempool/index.js';
import { EVMEngine, TransactionProcessor } from './vm/index.js';
import { RpcServer, WsServer } from './api/index.js';
import { genesis, buildGenesisBlock } from './config/index.js';
import fs from 'fs';
dotenv.config();
const p2pPort = Number(process.env.P2P_PORT) || 9000;
const p2pHost = process.env.P2P_HOST || '0.0.0.0';
const p2pBootstrap = process.env.BOOTSTRAP_PEERS ? process.env.BOOTSTRAP_PEERS.split(',') : [];
const rpcPort = Number(process.env.RPC_PORT) || 8545;
const rpcHost = process.env.RPC_HOST || '127.0.0.1';
const wsPort = Number(process.env.WS_PORT) || 8546;
const dataDir = process.env.DATA_DIR || './data';
const chainId = Number(process.env.CHAIN_ID) || genesis.chainId;
// Ensure data dir exists
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}
async function startNode() {
    console.log(`[INIT] Starting blockchain node (Chain ID: ${chainId})...`);
    // 1. Storage & State
    const db = new Database(dataDir);
    await db.open();
    const stateManager = new StateManager(db);
    await stateManager.loadFromDB(); // Attempt to load existing state
    // 2. Consensus Engine
    const consensus = new ProofOfStake();
    // 3. VM & Transactions
    const evmEngine = new EVMEngine(stateManager);
    const txProcessor = new TransactionProcessor(stateManager, evmEngine);
    const mempool = new Mempool();
    // 4. Blockchain
    const blockchain = new Blockchain({ chainId });
    // Initialize genesis if no chain
    if (blockchain.getLength() === 0) {
        console.log('[INIT] Creating genesis block and state...');
        const genesisBlock = buildGenesisBlock(genesis);
        blockchain.initializeGenesis(genesisBlock);
        // Setup initial allocations
        for (const [address, alloc] of Object.entries(genesis.alloc)) {
            const acc = stateManager.getAccount(address);
            acc.balance = BigInt(alloc.balance);
        }
        // Setup initial validators
        for (const val of genesis.validators) {
            consensus.addValidator(val.address, val.pubKey, BigInt(val.stake));
        }
        await stateManager.saveToDB();
    }
    // 5. API & WebSocket
    const wsServer = new WsServer(wsPort, rpcHost);
    wsServer.start();
    const rpcServer = new RpcServer(rpcPort, rpcHost, blockchain, stateManager, mempool, evmEngine, txProcessor, consensus);
    await rpcServer.start();
    // 6. Network (P2P + Gossip)
    const network = new NetworkNode({
        port: p2pPort,
        host: p2pHost,
        bootstrapPeers: p2pBootstrap,
    });
    const gossipCallbacks = {
        onBlock: async (block) => {
            console.log(`[GOSSIP] Received block: ${block.index} (${block.hash.slice(0, 10)})`);
            // Basic validation and addition
            if (!blockchain.hasBlock(block.hash)) {
                const validation = blockchain.addBlock(block);
                if (validation.success) {
                    txProcessor.processBlock(block);
                    await stateManager.saveToDB();
                    consensus.processBlock(block);
                    // Remove mined txs from mempool
                    const txHashes = block.transactions.map(tx => tx.hash);
                    mempool.removeConfirmed(txHashes);
                    wsServer.broadcastNewBlock(block);
                }
                else {
                    console.warn(`[GOSSIP] Rejected block: ${validation.error}`);
                }
            }
        },
        onTransaction: (tx) => {
            if (!mempool.hasTransaction(tx.hash)) {
                console.log(`[GOSSIP] Received tx: ${tx.hash.slice(0, 10)}`);
                mempool.addTransaction(tx);
                wsServer.broadcastNewTransaction(tx);
            }
        }
    };
    const gossip = new GossipManager(network, gossipCallbacks);
    await network.start();
    gossip.subscribe();
    // 7. Validator Loop (if enabled)
    const valPrivKey = process.env.VALIDATOR_PRIVATE_KEY;
    const valEnabled = process.env.VALIDATOR_ENABLED === 'true';
    if (valEnabled && valPrivKey) {
        console.log('[VALIDATOR] Node is running as a validator');
        // In a full implementation, you'd load the account, public key, and loop
        // over slot times to propose blocks if selected by `consensus.selectProposer`.
        // For this scaffolding, we only log the mode.
    }
    console.log('[INIT] Node ready and syncing.');
    // Cleanup on exit
    process.on('SIGINT', async () => {
        console.log('\n[SHUTDOWN] Stopping node gracefully...');
        await network.stop();
        await rpcServer.stop();
        wsServer.stop();
        await db.close();
        process.exit(0);
    });
}
startNode().catch(err => {
    console.error('[FATAL ERROR]', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map