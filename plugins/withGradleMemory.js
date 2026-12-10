// Lowers memory use and build time of the Android Gradle build on EAS.
// The production .aab build failed with "Gradle build daemon disappeared
// unexpectedly" (out of memory on the free EAS machine). With the memory
// settings it no longer crashed, but it hit the free plan's 45-minute limit
// while compiling native C++ (Skia, Reanimated, Worklets) for 4 ABIs.
// Only armeabi-v7a and arm64-v8a are built: x86/x86_64 are emulator-only, and
// real phones and Google Play need just the two ARM ABIs.
// There is no android/ folder in git (EAS runs prebuild), so these settings
// are applied here. Each key is replaced if it already exists, never duplicated.
const { withGradleProperties } = require('expo/config-plugins');

const SETTINGS = {
  'org.gradle.jvmargs': '-Xmx3072m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError',
  'org.gradle.parallel': 'false',
  'org.gradle.workers.max': '3',
  'kotlin.compiler.execution.strategy': 'in-process',
  reactNativeArchitectures: 'armeabi-v7a,arm64-v8a',
};

module.exports = function withGradleMemory(config) {
  return withGradleProperties(config, (cfg) => {
    const keys = Object.keys(SETTINGS);
    cfg.modResults = cfg.modResults.filter(
      (item) => !(item.type === 'property' && keys.includes(item.key)),
    );
    for (const key of keys) {
      cfg.modResults.push({ type: 'property', key, value: SETTINGS[key] });
    }
    return cfg;
  });
};
