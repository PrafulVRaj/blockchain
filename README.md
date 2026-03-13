# Blockchain Mainnet Node

An advanced, decentralized Proof-of-Stake (PoS) blockchain network with full EVM compatibility, built with TypeScript.

## 🚀 Features

- **EVM Compatibility**: Run Ethereum smart contracts and use standard EVM tools.
- **Proof of Stake (PoS)**: Energy-efficient consensus mechanism with validator management and epoch-based rewards.
- **P2P Networking**: Robust peer-to-peer communication using `libp2p` and GossipSub for block and transaction propagation.
- **Decentralized Storage**: State management powered by LevelDB for efficient data persistence.
- **HD Wallet Support**: BIP-39 mnemonic phrase support and Hierarchical Deterministic (HD) wallet derivation.
- **JSON-RPC & WebSocket**: Standardized API for interacting with the node, supporting both polling and real-time updates.

## 🛠 Tech Stack

- **Language**: TypeScript / Node.js
- **Network**: [libp2p](https://libp2p.io/)
- **State/VM**: [@ethereumjs/evm](https://github.com/ethereumjs/ethereumjs-monorepo)
- **Database**: [LevelDB](https://leveljs.org/)
- **API**: [Fastify](https://www.fastify.io/) & [ws](https://github.com/websockets/ws)

## 📁 Project Structure

```text
src/
├── api/        # JSON-RPC and WebSocket servers
├── config/     # Genesis config and initialization
├── consensus/  # Proof of Stake implementation
├── core/       # Blockchain and Transaction logic
├── crypto/     # Cryptographic utilities (ECDSA, Keccak)
├── mempool/    # Pending transaction management
├── network/    # P2P node and Gossip protocol
├── state/      # Account and State management (Trie-based)
├── vm/         # EVM execution engine and Tx processor
└── wallet/     # BIP-39 and HD wallet tools
```

## 🏁 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm

### Installation

```bash
git clone https://github.com/yourusername/blockProjects.git
cd blockProjects
npm install
```

### Running the Node

```bash
# Build the project
npm run build

# Start the node in development mode (recommended)
npm run dev
```

The node will start:
- **RPC Server**: `http://127.0.0.1:8545`
- **P2P Port**: `9000`

## ⌨️ CLI Usage

Managed through the built-in CLI tool:

```bash
# Create a new wallet
npm run cli -- create-wallet

# Sign a transaction offline
npm run cli -- sign-tx --priv <key> --to <address> --val <amount> --nonce <num>
```

## 🧪 Testing

Run the full test suite using Jest:

```bash
npm test
```

## 📜 License

MIT License. See `LICENSE` for details.
