import { StateManager } from '../src/state/stateManager.js';
import { Database } from '../src/state/db.js';
import { EVMEngine } from '../src/vm/evm.js';
import { generateKeyPair } from '../src/crypto/keys.js';
import path from 'path';
import fs from 'fs';

describe('EVM Engine (Simplified Execution)', () => {
  let db: Database;
  let stateManager: StateManager;
  let evm: EVMEngine;
  let testDir: string;

  beforeEach(async () => {
    testDir = path.join(__dirname, `test_data_${Date.now()}_${Math.random().toString(36).substring(7)}`);
    fs.mkdirSync(testDir, { recursive: true });
    db = new Database(testDir);
    await db.open();
    stateManager = new StateManager(db);
    evm = new EVMEngine(stateManager);
  });

  afterEach(async () => {
    await db.close();
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should deploy a contract', () => {
    const callerKp = generateKeyPair();
    const caller = stateManager.getAccount(callerKp.address);
    caller.balance = 500000n; // Fund caller
    
    // Deployment uses CREATE_GAS (32000) + BASE_GAS (21000) + byte storage cost
    const bytecode = '0x608060405234801561001057600080fd5b506004361061002b5760003560e01c80635454545414610030578063555555551461004a575b600080fd'; // Dummy bytecode
    
    const res = evm.deployContract(
      callerKp.address,
      bytecode,
      0n, // no value transfer
      100000n // gas limit
    );
    
    expect(res.success).toBe(true);
    expect(res.contractAddress).toBeDefined();
    expect(res.gasUsed).toBeGreaterThan(53000n); // 32k + 21k
    
    // Verify state was updated
    const code = stateManager.getContractCode(res.contractAddress!);
    expect(code).toEqual(bytecode);
    
    const updatedCaller = stateManager.getAccount(callerKp.address);
    // Since our test caller doesn't actually deduct gas directly in deployContract (handled by tx processor),
    // we only check if value was transferred (it wasn't). But EVM engine returns gas used.
    expect(updatedCaller.balance).toEqual(500000n); 
  });

  it('should execute SSTORE and SLOAD via simulated calldata', () => {
    const callerKp = generateKeyPair();
    const caller = stateManager.getAccount(callerKp.address);
    caller.balance = 1000000n;
    
    const contractAddr = '0x' + '1'.repeat(40);
    // Set some bytes so it's a contract
    stateManager.setContractCode(contractAddr, '0x00');
    
    // Test SSTORE (selector 55555555)
    // Calldata: 4 bytes selector + 32 bytes key + 32 bytes value
    const key = 'a'.repeat(64);
    const value = 'b'.repeat(64);
    const sstoreData = `55555555${key}${value}`;
    
    const storeRes = evm.callContract(
      callerKp.address, 
      contractAddr, 
      sstoreData, 
      0n, 
      100000n
    );
    
    expect(storeRes.success).toBe(true);
    expect(storeRes.logs).toHaveLength(1); // EVM emits log for call
    
    // Verify storage was updated in StateManager
    const storedVal = stateManager.getContractStorage(contractAddr, key);
    expect(storedVal).toEqual(value);
    
    // Test SLOAD (selector 54545454)
    // Calldata: 4 bytes selector + 32 bytes key
    const sloadData = `54545454${key}`;
    const loadRes = evm.callContract(
      callerKp.address, 
      contractAddr, 
      sloadData, 
      0n, 
      100000n
    );
    
    expect(loadRes.success).toBe(true);
    expect(loadRes.returnValue).toEqual(value);
  });

  it('should run out of gas', () => {
    const callerKp = generateKeyPair();
    const caller = stateManager.getAccount(callerKp.address);
    caller.balance = 1000000n;
    
    const contractAddr = '0x' + '2'.repeat(40);
    stateManager.setContractCode(contractAddr, '0x00');
    
    // Needs BASE_GAS (21000) + CALL_GAS (700) + calldata cost (3/byte) + SSTORE_GAS (20000)
    // Provide only 30000 - should fail on SSTORE
    const key = 'c'.repeat(64);
    const value = 'd'.repeat(64);
    const sstoreData = `55555555${key}${value}`;
    
    const storeRes = evm.callContract(
      callerKp.address, 
      contractAddr, 
      sstoreData, 
      0n, 
      30000n 
    );
    
    expect(storeRes.success).toBe(false);
    expect(storeRes.error).toContain('Out of gas');
    
    // Storage shouldn't be updated
    const storedVal = stateManager.getContractStorage(contractAddr, key);
    expect(storedVal).toEqual('0x' + '00'.repeat(32)); // Default
  });
});
