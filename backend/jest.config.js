module.exports = {
  testEnvironment: 'node',
  transform: {},
  coverageProvider: 'v8',
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/scripts/**'
  ],
  verbose: true
};
