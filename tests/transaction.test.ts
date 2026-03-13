import { Transaction, TransactionType } from '../src/core/transaction.js';
import { generateKeyPair } from '../src/crypto/keys.js';

describe('Transaction', () => {
  it('should create valid transfer transaction', () => {
    const fromKp = generateKeyPair();
    const toKp = generateKeyPair();
    
    const tx = new Transaction({
      type: TransactionType.TRANSFER,
      from: fromKp.address,
      to: toKp.address,
      value: 100n,
      fee: 0n,
      nonce: 0,
      data: '0x',
      gasLimit: 21000n,
      gasPrice: 1n,
      timestamp: Date.now()
    });
    
    expect(tx.hash).toBeDefined();
    
    // Unsigned tx should be invalid
    const invalidVal = tx.validate();
    expect(invalidVal.valid).toBe(false);
    expect(invalidVal.error).toContain('Invalid signature');
    
    tx.sign(fromKp.privateKey);
    
    const validVal = tx.validate();
    expect(validVal.valid).toBe(true);
  });
  
  it('should detect invalid transactions', () => {
    const fromKp = generateKeyPair();
    
    const tx = new Transaction({
      type: TransactionType.TRANSFER,
      from: 'invalid address',
      to: 'invalid address',
      value: -10n,
      fee: 0n,
      nonce: -1,
      data: '0x',
      gasLimit: 0n,
      gasPrice: -1n,
      timestamp: Date.now()
    });
    
    const val = tx.validate();
    expect(val.valid).toBe(false);
    expect(val.error).toContain('Invalid from address');
  });

  it('should serialize and deserialize correctly', () => {
    const fromKp = generateKeyPair();
    const toKp = generateKeyPair();
    
    const tx = new Transaction({
      type: TransactionType.TRANSFER,
      from: fromKp.address,
      to: toKp.address,
      value: 100n,
      fee: 0n,
      nonce: 0,
      data: '0x',
      gasLimit: 21000n,
      gasPrice: 1n,
      timestamp: Date.now()
    });
    
    tx.sign(fromKp.privateKey);
    
    const json = tx.toJSON();
    const restoredTx = Transaction.fromJSON(json);
    
    expect(restoredTx.hash).toEqual(tx.hash);
    expect(restoredTx.signature).toEqual(tx.signature);
    expect(restoredTx.validate().valid).toBe(true);
  });
});
