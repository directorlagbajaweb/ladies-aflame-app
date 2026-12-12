// Lowers memory use and build time of the Android release build on EAS.
// The production .aab build (gradlew :app:bundleRelease) kept failing with
// "Gradle build daemon disappeared unexpectedly": the OS killing it for memory
// on the free EAS machine (4 vCPUs, 15.6 GB). The build logs show the kill
// always comes while react-native-skia's C++ compiles
// (:shopify_react-native-skia:buildCMakeRelWithDebInfo) with R8 running in
// the Gradle daemon at the same time. Ninja runs 6 compiles at once there
// (4 CPUs + 2), and each Skia file needs 1-1.5 GB, on top of the daemon's
// ~5-6 GB. An earlier attempt also hit the free plan's 45-minute limit
// while compiling native C++ (Skia, Reanimated, Worklets) for 4 ABIs.
// - Skia's C++ builds one file at a time (a CMake/Ninja job pool of 1). This
//   is the fix for the kills. Reanimated and Worklets are lighter, keep full speed.
// - Gradle runs at most 2 tasks at once.
// - Only armeabi-v7a and arm64-v8a: x86/x86_64 are emulator-only; real phones
//   and Google Play need just the two ARM ABIs.
// - Release lint (lintVital) is off: it is memory-heavy and runs in bundleRelease.
// - Kotlin daemon capped at 1 GB.
// Note: on EAS, GRADLE_OPTS sets -Dorg.gradle.jvmargs (4 GB heap) and
// -Dorg.gradle.parallel=true, which win over gradle.properties. So the heap
// and parallel settings below apply to local builds only; on EAS the daemon
// keeps 4 GB, which R8 needs anyway.
// There is no android/ folder in git (EAS runs prebuild), so these settings
// are applied here. Each property is replaced if it exists, never duplicated,
// and the Gradle blocks are tagged sections that are added only once.
const { withGradleProperties, withAppBuildGradle, withProjectBuildGradle } = require('expo/config-plugins');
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

// The Gradle project name react-native-skia gets from autolinking (seen in
// the EAS logs as :shopify_react-native-skia). CMAKE_JOB_POOLS defines a Ninja
// pool, and CMAKE_JOB_POOL_COMPILE/LINK put every compile and link step in
// it, so at most one runs at a time per ABI. withPlugin runs as soon as the
// library applies the Android plugin, before its own android { } block, and
// cmake arguments(...) appends, so Skia's own arguments are kept.
const SKIA_PROJECT = 'shopify_react-native-skia';
const SKIA_BLOCK = [
  'subprojects { sub ->',
  `    if (sub.name == '${SKIA_PROJECT}') {`,
  "        sub.pluginManager.withPlugin('com.android.library') {",
  '            sub.android.defaultConfig.externalNativeBuild.cmake.arguments(',
  "                '-DCMAKE_JOB_POOLS=rnskia=1',",
  "                '-DCMAKE_JOB_POOL_COMPILE=rnskia',",
  "                '-DCMAKE_JOB_POOL_LINK=rnskia'",
  '            )',
  '        }',
  '    }',
  '}',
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

function withSkiaOneCompileAtATime(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('withGradleMemory: android/build.gradle is not Groovy; cannot limit Skia C++ jobs.');
    }
    // Added after the React Native root-project plugin line (the file's last
    // line in the template), never above buildscript { }, which must come first.
    cfg.modResults.contents = mergeContents({
      src: cfg.modResults.contents,
      newSrc: SKIA_BLOCK,
      tag: 'ladies-aflame-skia-one-cpp-job',
      anchor: /^apply plugin:\s*["']com\.facebook\.react\.rootproject["']/m,
      offset: 1,
      comment: '//',
    }).contents;
    return cfg;
  });
}

module.exports = function withGradleMemory(config) {
  return withSkiaOneCompileAtATime(withReleaseLintOff(withMemoryProperties(config)));
};
