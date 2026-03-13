import { Mempool } from '../src/mempool/mempool.js';
import { Transaction, TransactionType } from '../src/core/transaction.js';
import { generateKeyPair } from '../src/crypto/keys.js';

describe('Mempool', () => {
  let mempool: Mempool;

  beforeEach(() => {
    // Small size for testing eviction
    mempool = new Mempool(3);
  });

  const createTx = (nonce: number, gasPrice: bigint, fromPk: string) => {
    const fromKp = require('../src/crypto/keys.js').keyPairFromPrivate(fromPk);
    const toKp = generateKeyPair();
    
    const tx = new Transaction({
      type: TransactionType.TRANSFER,
      from: fromKp.address,
      to: toKp.address,
      value: 100n,
      fee: 0n,
      nonce: nonce,
      data: '0x',
      gasLimit: 21000n,
      gasPrice: gasPrice,
      timestamp: Date.now()
    });
    
    tx.sign(fromKp.privateKey);
    return tx;
  };

  it('should add valid transactions', () => {
    const kp = generateKeyPair();
    const tx = createTx(0, 10n, kp.privateKey);
    
    const res = mempool.addTransaction(tx);
    expect(res.added).toBe(true);
    expect(mempool.getSize()).toBe(1);
    expect(mempool.hasTransaction(tx.hash)).toBe(true);
  });

  it('should reject duplicates', () => {
    const kp = generateKeyPair();
    const tx = createTx(0, 10n, kp.privateKey);
    
    mempool.addTransaction(tx);
    const res = mempool.addTransaction(tx);
    
    expect(res.added).toBe(false);
    expect(res.error).toContain('already in mempool');
    expect(mempool.getSize()).toBe(1);
  });

  it('should order by gas price and respect limits', () => {
    const kp = generateKeyPair();
    const txLow = createTx(0, 10n, kp.privateKey);
    const txHigh = createTx(1, 50n, kp.privateKey);
    const txMid = createTx(2, 25n, kp.privateKey);
    
    mempool.addTransaction(txLow);
    mempool.addTransaction(txHigh);
    mempool.addTransaction(txMid);
    
    const blockTxs = mempool.getTransactionsForBlock(2, 100000n);
    
    expect(blockTxs).toHaveLength(2);
    // Highest gas price first
    expect(blockTxs[0].hash).toEqual(txHigh.hash);
    expect(blockTxs[1].hash).toEqual(txMid.hash);
  });

  it('should evict lowest gas price when full', () => {
    const kp = generateKeyPair();
    const tx1 = createTx(0, 10n, kp.privateKey);
    const tx2 = createTx(1, 20n, kp.privateKey);
    const tx3 = createTx(2, 30n, kp.privateKey);
    const tx4 = createTx(3, 40n, kp.privateKey); // Should evict tx1
    
    mempool.addTransaction(tx1);
    mempool.addTransaction(tx2);
    mempool.addTransaction(tx3);
    
    expect(mempool.getSize()).toBe(3);
    
    const res = mempool.addTransaction(tx4);
    expect(res.added).toBe(true);
    expect(mempool.getSize()).toBe(3);
    
    expect(mempool.hasTransaction(tx1.hash)).toBe(false); // Evicted
    expect(mempool.hasTransaction(tx4.hash)).toBe(true);  // Added
  });

  it('should reject low gas price when full', () => {
    const kp = generateKeyPair();
    const tx1 = createTx(0, 20n, kp.privateKey);
    const tx2 = createTx(1, 30n, kp.privateKey);
    const tx3 = createTx(2, 40n, kp.privateKey);
    const txLow = createTx(3, 10n, kp.privateKey); // Lower than minimum in pool
    
    mempool.addTransaction(tx1);
    mempool.addTransaction(tx2);
    mempool.addTransaction(tx3);
    
    const res = mempool.addTransaction(txLow);
    expect(res.added).toBe(false);
    expect(res.error).toContain('gas price too low');
    expect(mempool.hasTransaction(txLow.hash)).toBe(false);
  });
});
