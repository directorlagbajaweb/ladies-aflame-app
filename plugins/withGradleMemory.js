const { withGradleProperties } = require('@expo/config-plugins');
const { withAppBuildGradle } = require('@expo/config-plugins');

module.exports = function withGradleMemory(config) {
  return withGradleProperties(config, config => {
    // Remove existing properties added by this plugin
    delete config.modResults['org.gradle.jvmargs'];
    delete config.modResults['org.gradle.parallel'];
    delete config.modResults['org.gradle.workers.max'];
    delete config.modResults['reactNativeArchitectures'];
    delete config.modResults['kotlin.daemon.jvmargs'];
    delete config.modResults['kotlin.compiler.execution.strategy'];

    // Add updated properties
    config.modResults['org.gradle.jvmargs'] = '-Xmx2048m -XX:MaxMetaspaceSize=512m -XX:+HeapDumpOnOutOfMemoryError';
    config.modResults['org.gradle.parallel'] = 'false';
    config.modResults['org.gradle.workers.max'] = '2';  
    config.modResults['reactNativeArchitectures'] = 'armeabi-v7a,arm64-v8a';
    config.modResults['kotlin.daemon.jvmargs'] = '-Xmx1024m';

    return config;
  });
};

const tag = 'ladies-aflame-disable-release-lint';

module.exports = function withDisableReleaseLint(config) {
  return withAppBuildGradle(config, config => {
    if (config.modResults.contents.includes(tag)) {
      // Already added, skip
      return config;
    }
    config.modResults.contents = config.modResults.contents.replace(
      /android\s*\{/,
      `android {
        ${tag}
        lint {
          checkReleaseBuilds false
          abortOnError false
        }
      `);

    return config;
  });
};

module.exports = function withSkiaCMakeAdjustments(config) {
  return withAppBuildGradle(config, config => {
    if (config.modResults.contents.includes('-DCMAKE_JOB_POOLS')) {
      return config;
    }

    config.modResults.contents = config.modResults.contents.replace(
      'project.ext.react = [',
      `project.ext.react = [
        cmake: [
          arguments: ["-DCMAKE_JOB_POOLS=ninja\\=1", "-DCMAKE_JOB_POOL_COMPILE:STRING=1", "-DCMAKE_JOB_POOL_LINK:STRING=1"]
        ],
      `
    );

    return config;
  });
};