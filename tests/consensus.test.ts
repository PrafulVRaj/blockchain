import { ProofOfStake, MIN_STAKE } from '../src/consensus/pos.js';
import { ValidatorStatus } from '../src/consensus/validator.js';
import { Blockchain } from '../src/core/blockchain.js';
import { Block } from '../src/core/block.js';
import { generateKeyPair } from '../src/crypto/keys.js';
import { keccak256 } from '../src/crypto/hash.js';

describe('Proof of Stake', () => {
  let pos: ProofOfStake;

  beforeEach(() => {
    pos = new ProofOfStake();
  });

  it('should add valid validators', () => {
    const kp = generateKeyPair();
    const stake = MIN_STAKE + 100n;
    
    const res = pos.addValidator(kp.address, kp.publicKey, stake);
    
    expect(res.success).toBe(true);
    const validators = pos.getActiveValidators();
    expect(validators).toHaveLength(1);
    expect(validators[0].address).toEqual(kp.address.toLowerCase());
    expect(validators[0].stake).toEqual(stake);
  });

  it('should reject validators with insufficient stake', () => {
    const kp = generateKeyPair();
    const stake = MIN_STAKE - 1n;
    
    const res = pos.addValidator(kp.address, kp.publicKey, stake);
    
    expect(res.success).toBe(false);
    expect(res.error).toContain('Minimum stake');
    expect(pos.getActiveValidators()).toHaveLength(0);
  });

  it('should correctly select a proposer based on stake', () => {
    const kp1 = generateKeyPair(); // High stake
    const kp2 = generateKeyPair(); // Low stake
    
    pos.addValidator(kp1.address, kp1.publicKey, 90000n * 10n**18n);
    pos.addValidator(kp2.address, kp2.publicKey, 1000n * 10n**18n);
    
    const epoch = 1;
    const slot = 0;
    const startTime = Date.now();
    
    const proposer = pos.selectProposer(epoch, slot, startTime);
    expect(proposer).toBeDefined();
    
    // In a probabilistic test we can't assert exactly who won, but the API should work
    expect([kp1.address.toLowerCase(), kp2.address.toLowerCase()]).toContain(proposer);
  });

  it('should slash double signers', () => {
    const kp = generateKeyPair();
    const stake = MIN_STAKE;
    pos.addValidator(kp.address, kp.publicKey, stake);
    
    const slot = 5;
    const hash1 = '0x123';
    const hash2 = '0x456';
    
    // First sign is OK
    const slashed1 = pos.checkDoubleSign(slot, kp.address, hash1);
    expect(slashed1).toBe(false);
    
    // Second sign for SAME slot -> SLASH
    const slashed2 = pos.checkDoubleSign(slot, kp.address, hash2);
    expect(slashed2).toBe(true);
    
    const validator = pos.getValidator(kp.address);
    expect(validator?.status).toEqual(ValidatorStatus.JAILED);
    expect(validator?.stake).toBeLessThan(stake);
  });

  it('should validate blocks from active validators', () => {
    const kp = generateKeyPair();
    pos.addValidator(kp.address, kp.publicKey, MIN_STAKE);
    
    const block = new Block({
      index: 1,
      timestamp: Date.now(),
      previousHash: '0x000',
      merkleRoot: '',
      stateRoot: '0x000',
      validator: kp.address, // Correct validator
      chainId: 1337,
      gasLimit: 3000000n,
      gasUsed: 0n
    }, []);
    block.sign(kp.privateKey);
    
    const blockchain = new Blockchain(); // Mock
    const val = pos.validateBlock(block, blockchain);
    
    expect(val.valid).toBe(true);
  });

  it('should reject blocks from non-validators', () => {
    const kp = generateKeyPair(); // Not added to PoS set
    
    const block = new Block({
      index: 1,
      timestamp: Date.now(),
      previousHash: '0x000',
      merkleRoot: '',
      stateRoot: '0x000',
      validator: kp.address,
      chainId: 1337,
      gasLimit: 3000000n,
      gasUsed: 0n
    }, []);
    block.sign(kp.privateKey);
    
    const blockchain = new Blockchain();
    const val = pos.validateBlock(block, blockchain);
    
    expect(val.valid).toBe(false);
    expect(val.error).toContain('Unknown validator');
  });
});
