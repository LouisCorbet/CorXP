const version = process.env.CORXP_VERSION ?? '0.1.0';
const isWindows = process.platform === 'win32';
const versionCode = Number(process.env.CORXP_VERSION_CODE ?? '1');

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error('CORXP_VERSION doit être au format x.y.z');
}
if (!Number.isSafeInteger(versionCode) || versionCode < 1) {
  throw new Error('CORXP_VERSION_CODE doit être un entier positif');
}

module.exports = {
  expo: {
    name: 'CorXP',
    slug: 'corxp',
    scheme: 'corxp',
    version,
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    android: {
      package: 'fr.louiscorbet.corxp',
      versionCode
    },
    plugins: [
      'expo-notifications',
      // Masquer la barre de navigation dès l'ouverture de l'application Android.
      // Le geste système permet toujours de la faire réapparaître temporairement.
      ['expo-navigation-bar', { hidden: true }],
      // Ninja 1.10 (CMake 3.22.1) échoue sur les chemins C++ longs sous Windows.
      // CMake récent uniquement sur Windows : ne pas imposer cette version aux builds Linux.
      ['expo-build-properties', { android: isWindows ? { cmakeVersion: '3.31.6' } : {} }],
      [
        'expo-widgets',
        {
          enableAndroid: true,
          widgets: [
            {
              name: 'ProgressWidget',
              displayName: 'CorXP — Progression',
              description: 'Niveau et expérience du profil local',
              android: {
                targetCellWidth: 4,
                targetCellHeight: 2
              }
            }
          ]
        }
      ],
      './plugins/withCorxpReleaseSigning'
    ],
    extra: {
      deployment: 'local-first'
    }
  }
};
