const { withAppBuildGradle } = require('expo/config-plugins');

// Gradle est généré par Expo CNG ; injecter la signature à chaque prebuild.
// Les secrets ne sont jamais stockés dans le dépôt ni dans android/.
module.exports = function withCorxpReleaseSigning(config) {
  return withAppBuildGradle(config, config => {
    if (config.modResults.language !== 'groovy') {
      throw new Error('CorXP : Android Gradle Groovy requis pour le plugin de signature');
    }
    let source = config.modResults.contents;
    const releaseConfig = `
        release {
            if (System.getenv('CORXP_KEYSTORE_FILE')) {
                storeFile file(System.getenv('CORXP_KEYSTORE_FILE'))
                storePassword System.getenv('CORXP_KEYSTORE_PASSWORD')
                keyAlias System.getenv('CORXP_KEY_ALIAS')
                keyPassword System.getenv('CORXP_KEY_PASSWORD')
            }
        }
`;
    const signingBlock = /signingConfigs\s*\{/;
    if (!signingBlock.test(source)) {
      throw new Error('CorXP : bloc signingConfigs introuvable dans app/build.gradle');
    }
    source = source.replace(signingBlock, match => match + releaseConfig);

    const buildTypesStart = source.indexOf('buildTypes {');
    if (buildTypesStart === -1) {
      throw new Error('CorXP : bloc buildTypes introuvable dans app/build.gradle');
    }
    const prefix = source.slice(0, buildTypesStart);
    let suffix = source.slice(buildTypesStart);
    if (!/signingConfig\s+signingConfigs\.debug/.test(suffix)) {
      throw new Error('CorXP : signature debug de release introuvable ; vérifier template Gradle');
    }
    // Modifie seulement la signature déclarée dans buildTypes.release ;
    // le build debug doit rester signé avec son keystore de développement.
    const releaseStart = suffix.indexOf('release {');
    if (releaseStart === -1) throw new Error('CorXP : buildTypes.release introuvable');
    const before = suffix.slice(0, releaseStart);
    let releaseAndAfter = suffix.slice(releaseStart);
    if (!/signingConfig\s+signingConfigs\.debug/.test(releaseAndAfter)) {
      throw new Error('CorXP : signature attendue introuvable dans release');
    }
    if (process.env.CORXP_USE_DEBUG_SIGNING !== '1') {
      releaseAndAfter = releaseAndAfter.replace(/signingConfig\s+signingConfigs\.debug/, 'signingConfig signingConfigs.release');
    }
    suffix = before + releaseAndAfter;
    config.modResults.contents = prefix + suffix;
    return config;
  });
};
