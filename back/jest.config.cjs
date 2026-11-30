module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/test'],
  testMatch: ['**/?(*.)+(spec|e2e-spec).ts'],
  clearMocks: true,
  maxWorkers: 1,
};
