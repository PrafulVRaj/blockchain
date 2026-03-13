import { Block } from '../src/core/block.js';
import { Transaction, TransactionType } from '../src/core/transaction.js';
import { generateKeyPair } from '../src/crypto/keys.js';
import { keccak256 } from '../src/crypto/hash.js';

describe('Block', () => {
  it('should create valid genesis block', () => {
    const genesis = Block.createGenesis(1337);
    
    expect(genesis.index).toBe(0);
    expect(genesis.previousHash).toEqual('0'.repeat(64));
    expect(genesis.transactions).toHaveLength(0);
    expect(genesis.hash).toBeDefined();
    
    const val = genesis.validate(null);
    expect(val.valid).toBe(true);
  });

  it('should validate a normal block with transactions', () => {
    const genesis = Block.createGenesis(1337);
    
    const valKp = generateKeyPair();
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
    
    const block = new Block({
      index: 1,
      timestamp: Date.now(),
      previousHash: genesis.hash,
      merkleRoot: '', // will be computed in constructor
      stateRoot: keccak256('state'),
      validator: valKp.address,
      chainId: 1337,
      gasLimit: 30000000n,
      gasUsed: 21000n
    }, [tx]);
    
    block.sign(valKp.privateKey);
    
    const val = block.validate(genesis);
    expect(val.valid).toBe(true);
    expect(block.verifySignature()).toBe(true);
  });

  it('should reject block with wrong previous hash', () => {
     const genesis = Block.createGenesis(1337);
     
     const valKp = generateKeyPair();
     const block = new Block({
       index: 1,
       timestamp: Date.now(),
       previousHash: 'wronghash',
       merkleRoot: '',
       stateRoot: keccak256(''),
       validator: valKp.address,
       chainId: 1337,
       gasLimit: 30000000n,
       gasUsed: 0n
     }, []);
     
     block.sign(valKp.privateKey);
     const val = block.validate(genesis);
     
     expect(val.valid).toBe(false);
     expect(val.error).toContain('Previous hash mismatch');
  });

  it('should serialize and deserialize correctly', () => {
     const genesis = Block.createGenesis(1337);
     const json = genesis.toJSON();
     const restored = Block.fromJSON(json);
     
     expect(restored.hash).toEqual(genesis.hash);
     expect(restored.validate(null).valid).toBe(true);
  });
});
