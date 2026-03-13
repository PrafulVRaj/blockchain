import { WebSocketServer, WebSocket } from 'ws';
import { Block } from '../core/block.js';
import { Transaction } from '../core/transaction.js';

export class WsServer {
  private wss!: WebSocketServer;
  private port: number;
  private host: string;
  private clients: Set<WebSocket> = new Set();

  constructor(port: number, host: string) {
    this.port = port;
    this.host = host;
  }

  start(): void {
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

  stop(): void {
    for (const client of this.clients) {
      client.close();
    }
    if (this.wss) {
      this.wss.close();
    }
  }

  broadcast(event: string, data: any): void {
    const payload = JSON.stringify({ event, data });
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  broadcastNewBlock(block: Block): void {
    this.broadcast('newBlock', {
      index: block.index,
      hash: block.hash,
      transactions: block.transactions.length,
    });
  }

  broadcastNewTransaction(tx: Transaction): void {
    this.broadcast('newTransaction', {
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      value: tx.value.toString(),
    });
  }
}
