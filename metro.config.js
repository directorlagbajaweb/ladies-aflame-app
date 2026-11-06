// Learn more: https://docs.expo.dev/versions/v58.0.0/config/metro/
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// design-reference/ is a Figma Make web prototype kept for visual reference
// only. Block it so nothing from it can ever be bundled into the app.
const designReference = path.resolve(__dirname, 'design-reference');
const escaped = designReference.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

config.resolver.blockList = [
  ...[].concat(config.resolver.blockList ?? []),
  new RegExp(`^${escaped}(/.*)?$`),
];

module.exports = config;
