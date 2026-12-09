// Lowers memory use of the Android Gradle build on EAS.
// The production .aab build failed with "Gradle build daemon disappeared
// unexpectedly" (out of memory on the free EAS machine). There is no android/
// folder in git (EAS runs prebuild), so these settings are applied here.
// Each key is replaced if it already exists, never duplicated.
const { withGradleProperties } = require('expo/config-plugins');

const SETTINGS = {
  'org.gradle.jvmargs': '-Xmx3072m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError',
  'org.gradle.parallel': 'false',
  'org.gradle.workers.max': '2',
  'kotlin.compiler.execution.strategy': 'in-process',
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
