const base = require('./jest.config.cjs');

module.exports = {
  ...base,
  testMatch: ['<rootDir>/test/**/*.dbtest.ts'],
  testTimeout: 60_000,
};
