import { createLibp2p } from 'libp2p';
import { tcp } from '@libp2p/tcp';
import { noise } from '@chainsafe/libp2p-noise';
import { yamux } from '@chainsafe/libp2p-yamux';
import { gossipsub } from '@chainsafe/libp2p-gossipsub';
import { bootstrap } from '@libp2p/bootstrap';
import { identify } from '@libp2p/identify';
import { multiaddr } from '@multiformats/multiaddr';
/**
 * P2P Network Node using libp2p.
 */
export class NetworkNode {
    node;
    config;
    constructor(config) {
        this.config = config;
    }
    /**
     * Initialize and start the libp2p node.
     */
    async start() {
        const peerDiscovery = [];
        if (this.config.bootstrapPeers.length > 0) {
            peerDiscovery.push(bootstrap({
                list: this.config.bootstrapPeers,
            }));
        }
        this.node = await createLibp2p({
            addresses: {
                listen: [`/ip4/${this.config.host}/tcp/${this.config.port}`],
            },
            transports: [tcp()],
            connectionEncryption: [noise()],
            streamMuxers: [yamux()],
            peerDiscovery,
            services: {
                pubsub: gossipsub({
                    allowPublishToZeroTopicPeers: true,
                    emitSelf: false,
                }),
                identify: identify(),
            },
        });
        this.node.addEventListener('peer:discovery', (evt) => {
            // console.log(`Discovered peer: ${evt.detail.id.toString()}`);
        });
        this.node.addEventListener('peer:connect', (evt) => {
            // console.log(`Connected to peer: ${evt.detail.toString()}`);
        });
        this.node.addEventListener('peer:disconnect', (evt) => {
            // console.log(`Disconnected from peer: ${evt.detail.toString()}`);
        });
        await this.node.start();
        const listenAddrs = this.node.getMultiaddrs().map((ma) => ma.toString());
        console.log(`[P2P] Node started. Listening on: ${listenAddrs.join(', ')}`);
    }
    /**
     * Stop the libp2p node.
     */
    async stop() {
        if (this.node) {
            await this.node.stop();
            console.log('[P2P] Node stopped');
        }
    }
    /**
     * Check if node is started.
     */
    isStarted() {
        return this.node !== undefined && this.node.status === 'started';
    }
    /**
     * Get connected peer IDs.
     */
    getPeers() {
        if (!this.isStarted())
            return [];
        return this.node.getPeers().map((p) => p.toString());
    }
    /**
     * Dial a specific peer multiaddr.
     */
    async dialPeer(addr) {
        if (!this.isStarted())
            return;
        try {
            const ma = multiaddr(addr);
            await this.node.dial(ma);
            console.log(`[P2P] Dialed peer: ${addr}`);
        }
        catch (err) {
            console.error(`[P2P] Failed to dial peer ${addr}:`, err.message);
        }
    }
}
//# sourceMappingURL=node.js.map