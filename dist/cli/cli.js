import { Command } from 'commander';
import { Wallet } from '../wallet/wallet.js';
import { Transaction, TransactionType } from '../core/transaction.js';
const program = new Command();
program
    .name('block-cli')
    .description('CLI for interacting with the blockchain native features.')
    .version('1.0.0');
// Create Wallet Command
program
    .command('create-wallet')
    .description('Generate a new BIP-39 HD wallet and show mnemonic')
    .action(() => {
    const wallet = new Wallet();
    const mnemonic = wallet.getMnemonic();
    const account0 = wallet.deriveAccount(0);
    console.log('--- NEW WALLET CREATED ---');
    console.log(`Mnemonic Phrase: ${mnemonic}`);
    console.log('--- Account 0 ---');
    console.log(`Address:     ${account0.address}`);
    console.log(`Public Key:  0x${account0.publicKey}`);
    console.log(`Private Key: 0x${account0.privateKey}`);
    console.log('\n[!] Save your mnemonic in a secure location. It cannot be recovered.');
});
// Generate Offline Transaction
program
    .command('sign-tx')
    .description('Sign a raw transfer transaction offline (to be submitted via RPC)')
    .requiredOption('--priv <pk>', 'Private key (without 0x prefix)')
    .requiredOption('--to <address>', 'Destination address')
    .requiredOption('--val <amount>', 'Value to transfer in wei (e.g., 10000)')
    .requiredOption('--nonce <num>', 'Account nonce')
    .action((options) => {
    try {
        const tx = new Transaction({
            type: TransactionType.TRANSFER,
            from: '0x0000000000000000000000000000000000000000', // Need to compute from priv key
            to: options.to,
            value: BigInt(options.val),
            fee: 0n, // explicit fee not used deeply in favor of gas
            nonce: Number(options.nonce),
            data: '0x',
            gasLimit: 21000n,
            gasPrice: 1n,
            timestamp: Date.now()
        });
        // Quick derivation for 'from' address
        const { keyPairFromPrivate } = require('../crypto/keys.js');
        const kp = keyPairFromPrivate(options.priv);
        tx.from = kp.address;
        tx.sign(options.priv);
        console.log('--- SIGNED TRANSACTION JSON ---');
        console.log(JSON.stringify(tx.toJSON(), null, 2));
        console.log('\nSubmit this JSON via RPC method tx_sendTransaction');
    }
    catch (e) {
        console.error('Error signing transaction:', e.message);
    }
});
program.parse(process.argv);
//# sourceMappingURL=cli.js.map