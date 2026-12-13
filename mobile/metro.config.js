const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);
// Share only content and service artwork, never the website's React runtime.
config.watchFolders = [
  ...config.watchFolders,
  path.resolve(__dirname, '../src/help'),
  path.resolve(__dirname, '../public/services'),
];
// Assets outside the mobile folder need to resolve React Native's asset registry.
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  ...config.resolver.nodeModulesPaths,
];
module.exports = config;
