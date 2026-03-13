import { Blockchain } from '../src/core/blockchain.js';
import { Block } from '../src/core/block.js';
import { generateKeyPair } from '../src/crypto/keys.js';
import { keccak256 } from '../src/crypto/hash.js';

describe('Blockchain', () => {
  let blockchain: Blockchain;
  const valKp = generateKeyPair();

  beforeEach(() => {
    blockchain = new Blockchain({ chainId: 1337 });
    blockchain.initializeGenesis();
  });

  it('should initialize with genesis block', () => {
    expect(blockchain.getHeight()).toBe(0);
    expect(blockchain.getLength()).toBe(1);
    
    const genesis = blockchain.getLatestBlock();
    expect(genesis.index).toBe(0);
    expect(genesis.isGenesis()).toBe(true);
  });

  it('should add valid blocks', () => {
    const genesis = blockchain.getLatestBlock();
    
    const block1 = new Block({
      index: 1,
      timestamp: genesis.timestamp + 1000,
      previousHash: genesis.hash,
      merkleRoot: '',
      stateRoot: keccak256('1'),
      validator: valKp.address,
      chainId: 1337,
      gasLimit: 30000000n,
      gasUsed: 0n
    }, []);
    block1.sign(valKp.privateKey);
    
    const res1 = blockchain.addBlock(block1);
    expect(res1.success).toBe(true);
    expect(blockchain.getHeight()).toBe(1);
    expect(blockchain.getLatestBlock().hash).toEqual(block1.hash);
    
    const block2 = new Block({
      index: 2,
      timestamp: block1.timestamp + 1000,
      previousHash: block1.hash,
      merkleRoot: '',
      stateRoot: keccak256('2'),
      validator: valKp.address,
      chainId: 1337,
      gasLimit: 30000000n,
      gasUsed: 0n
    }, []);
    block2.sign(valKp.privateKey);
    
    const res2 = blockchain.addBlock(block2);
    expect(res2.success).toBe(true);
    expect(blockchain.getHeight()).toBe(2);
  });

  it('should reject invalid blocks', () => {
     const genesis = blockchain.getLatestBlock();
     
     const block1 = new Block({
       index: 2, // wrong index
       timestamp: genesis.timestamp + 1000,
       previousHash: genesis.hash,
       merkleRoot: '',
       stateRoot: keccak256('1'),
       validator: valKp.address,
       chainId: 1337,
       gasLimit: 30000000n,
       gasUsed: 0n
     }, []);
     block1.sign(valKp.privateKey);
     
     const res1 = blockchain.addBlock(block1);
     expect(res1.success).toBe(false);
     expect(res1.error).toContain('Invalid index');
  });

  it('should handle reorganizations', () => {
    const genesis = blockchain.getLatestBlock();
    
    // Create chain A (length 2)
    const block1A = new Block({
      index: 1, timestamp: genesis.timestamp + 1000, previousHash: genesis.hash,
      merkleRoot: '', stateRoot: keccak256('A1'), validator: valKp.address,
      chainId: 1337, gasLimit: 30000000n, gasUsed: 0n
    }, []);
    block1A.sign(valKp.privateKey);
    blockchain.addBlock(block1A);
    
    // Create chain B (length 3, branches from genesis)
    const block1B = new Block({
      index: 1, timestamp: genesis.timestamp + 2000, previousHash: genesis.hash,
      merkleRoot: '', stateRoot: keccak256('B1'), validator: valKp.address,
      chainId: 1337, gasLimit: 30000000n, gasUsed: 0n
    }, []);
    block1B.sign(valKp.privateKey);
    
    const block2B = new Block({
      index: 2, timestamp: block1B.timestamp + 1000, previousHash: block1B.hash,
      merkleRoot: '', stateRoot: keccak256('B2'), validator: valKp.address,
      chainId: 1337, gasLimit: 30000000n, gasUsed: 0n
    }, []);
    block2B.sign(valKp.privateKey);
    
    // Reorg to B
    const newChain = [genesis, block1B, block2B];
    const reorg = blockchain.reorganize(newChain);
    
    expect(reorg.applied).toBe(true);
    expect(blockchain.getHeight()).toBe(2);
    expect(blockchain.getLatestBlock().hash).toEqual(block2B.hash);
  });
});
