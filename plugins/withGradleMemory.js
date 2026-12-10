// Lowers memory use and build time of the Android release build on EAS.
// The production .aab build (gradlew :app:bundleRelease) kept failing with
// "Gradle build daemon disappeared unexpectedly" (the OS killing it for memory
// on the free EAS machine), right after the app module's Kotlin compile. An
// earlier attempt also hit the free plan's 45-minute limit while compiling
// native C++ (Skia, Reanimated, Worklets) for 4 ABIs.
// - Gradle heap 2 GB, Kotlin daemon capped at 1 GB (by default it inherits
//   Gradle's 2 GB), no parallel projects, 2 workers.
// - Only armeabi-v7a and arm64-v8a: x86/x86_64 are emulator-only; real phones
//   and Google Play need just the two ARM ABIs.
// - Release lint (lintVital) is off: it is memory-heavy and runs in bundleRelease.
// There is no android/ folder in git (EAS runs prebuild), so these settings
// are applied here. Each property is replaced if it exists, never duplicated,
// and the lint block is a tagged section that is added only once.
const { withGradleProperties, withAppBuildGradle } = require('expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

const SETTINGS = {
  'org.gradle.jvmargs': '-Xmx2048m -XX:MaxMetaspaceSize=512m -XX:+HeapDumpOnOutOfMemoryError',
  'org.gradle.parallel': 'false',
  'org.gradle.workers.max': '2',
  reactNativeArchitectures: 'armeabi-v7a,arm64-v8a',
  'kotlin.daemon.jvmargs': '-Xmx1024m',
};

// Removed if present, so Kotlin runs in its own (capped) daemon again.
const REMOVED = ['kotlin.compiler.execution.strategy'];

const LINT_BLOCK = [
  '    lint {',
  '        checkReleaseBuilds false',
  '        abortOnError false',
  '    }',
].join('\n');

function withMemoryProperties(config) {
  return withGradleProperties(config, (cfg) => {
    const keys = Object.keys(SETTINGS);
    const drop = [...keys, ...REMOVED];
    cfg.modResults = cfg.modResults.filter(
      (item) => !(item.type === 'property' && drop.includes(item.key)),
    );
    for (const key of keys) {
      cfg.modResults.push({ type: 'property', key, value: SETTINGS[key] });
    }
    return cfg;
  });
}

function withReleaseLintOff(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('withGradleMemory: app/build.gradle is not Groovy; cannot turn off release lint.');
    }
    // mergeContents throws if the anchor is missing, and leaves the file
    // unchanged if the tagged block is already there with the same content.
    cfg.modResults.contents = mergeContents({
      src: cfg.modResults.contents,
      newSrc: LINT_BLOCK,
      tag: 'ladies-aflame-disable-release-lint',
      anchor: /^android\s*\{/m,
      offset: 1,
      comment: '//',
    }).contents;
    return cfg;
  });
}

module.exports = function withGradleMemory(config) {
  return withReleaseLintOff(withMemoryProperties(config));
};
