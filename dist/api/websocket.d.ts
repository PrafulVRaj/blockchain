import { Block } from '../core/block.js';
import { Transaction } from '../core/transaction.js';
export declare class WsServer {
    private wss;
    private port;
    private host;
    private clients;
    constructor(port: number, host: string);
    start(): void;
    stop(): void;
    broadcast(event: string, data: any): void;
    broadcastNewBlock(block: Block): void;
    broadcastNewTransaction(tx: Transaction): void;
}
//# sourceMappingURL=websocket.d.ts.map