const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Support .wasm files for expo-sqlite web
config.resolver.assetExts.push('wasm');

// Support .web.ts platform-specific files
config.resolver.sourceExts = [
  'web.tsx', 'web.ts', 'web.js',
  ...config.resolver.sourceExts,
];

module.exports = config;
