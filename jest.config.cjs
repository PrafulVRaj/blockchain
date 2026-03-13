/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@crypto/(.*)$': '<rootDir>/src/crypto/$1',
    '^@core/(.*)$': '<rootDir>/src/core/$1',
    '^@consensus/(.*)$': '<rootDir>/src/consensus/$1',
    '^@network/(.*)$': '<rootDir>/src/network/$1',
    '^@state/(.*)$': '<rootDir>/src/state/$1',
    '^@mempool/(.*)$': '<rootDir>/src/mempool/$1',
    '^@vm/(.*)$': '<rootDir>/src/vm/$1',
    '^@api/(.*)$': '<rootDir>/src/api/$1',
    '^@wallet/(.*)$': '<rootDir>/src/wallet/$1',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: 'tsconfig.json',
      },
    ],
  },
};
