import { WebSocketServer, WebSocket } from 'ws';
export class WsServer {
    wss;
    port;
    host;
    clients = new Set();
    constructor(port, host) {
        this.port = port;
        this.host = host;
    }
    start() {
        this.wss = new WebSocketServer({ port: this.port, host: this.host });
        this.wss.on('connection', (ws) => {
            this.clients.add(ws);
            console.log(`[WS] Client connected. Total clients: ${this.clients.size}`);
            ws.on('close', () => {
                this.clients.delete(ws);
                console.log(`[WS] Client disconnected. Total clients: ${this.clients.size}`);
            });
        });
        console.log(`[WS] WebSocket server listening on ws://${this.host}:${this.port}`);
    }
    stop() {
        for (const client of this.clients) {
            client.close();
        }
        if (this.wss) {
            this.wss.close();
        }
    }
    broadcast(event, data) {
        const payload = JSON.stringify({ event, data });
        for (const client of this.clients) {
            if (client.readyState === WebSocket.OPEN) {
                client.send(payload);
            }
        }
    }
    broadcastNewBlock(block) {
        this.broadcast('newBlock', {
            index: block.index,
            hash: block.hash,
            transactions: block.transactions.length,
        });
    }
    broadcastNewTransaction(tx) {
        this.broadcast('newTransaction', {
            hash: tx.hash,
            from: tx.from,
            to: tx.to,
            value: tx.value.toString(),
        });
    }
}
//# sourceMappingURL=websocket.js.map