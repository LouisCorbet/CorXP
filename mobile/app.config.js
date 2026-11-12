const version = process.env.CORXP_VERSION ?? '0.1.0';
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
