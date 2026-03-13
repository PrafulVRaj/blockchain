import { Libp2p } from 'libp2p';
export interface NodeConfig {
    port: number;
    host: string;
    bootstrapPeers: string[];
}
/**
 * P2P Network Node using libp2p.
 */
export declare class NetworkNode {
    node: Libp2p;
    private config;
    constructor(config: NodeConfig);
    /**
     * Initialize and start the libp2p node.
     */
    start(): Promise<void>;
    /**
     * Stop the libp2p node.
     */
    stop(): Promise<void>;
    /**
     * Check if node is started.
     */
    isStarted(): boolean;
    /**
     * Get connected peer IDs.
     */
    getPeers(): string[];
    /**
     * Dial a specific peer multiaddr.
     */
    dialPeer(addr: string): Promise<void>;
}
//# sourceMappingURL=node.d.ts.map