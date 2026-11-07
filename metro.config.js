// Learn more: https://docs.expo.dev/versions/v58.0.0/config/metro/
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Folders that must never be bundled into the app:
// - design-reference/: a Figma Make web prototype kept for visual reference only.
// - data/: build inputs, such as the pinned Bible source zip. The app only ships
//   the files generated from it in src/content/bible/.
const blocked = ['design-reference', 'data'].map((dir) => {
  const escaped = path.resolve(__dirname, dir).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}(/.*)?$`);
});

config.resolver.blockList = [...[].concat(config.resolver.blockList ?? []), ...blocked];

module.exports = config;
