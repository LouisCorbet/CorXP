const changelog = require('./changelog.json');
const iconThemes=['earth','ocean','forest','ember','neon'];
const alternateIcons=Object.fromEntries(iconThemes.map(name=>[name,{
  android:{
    image:`./assets/icons/${name}-legacy.png`,
    foregroundImage:`./assets/icons/${name}-foreground.png`,
    monochromeImage:`./assets/icons/${name}-monochrome.png`,
    backgroundColor:({earth:'#F3EBDD',ocean:'#091B30',forest:'#10271D',ember:'#251517',neon:'#0A0A18'})[name]
  }
}]));
const release = require('./package.json');
const version = process.env.CORXP_VERSION ?? release.version;
if (changelog[0]?.version !== release.version) {
  throw new Error('La version du changelog doit correspondre à mobile/package.json');
}
const isWindows = process.platform === 'win32';
const versionCode = Number(process.env.CORXP_VERSION_CODE ?? release.corxp.androidVersionCode);

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error('CORXP_VERSION doit être au format x.y.z');
}
if (!Number.isSafeInteger(versionCode) || versionCode < 1) {
  throw new Error('CORXP_VERSION_CODE doit être un entier positif');
}

module.exports = {
  expo: {
    name: 'CorXP',
    icon: './assets/icons/dark-legacy.png',
    slug: 'corxp',
    scheme: 'corxp',
    version,
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    android: {
      package: 'fr.louiscorbet.corxp',
      permissions: [
        'android.permission.REQUEST_INSTALL_PACKAGES',
        'android.permission.SCHEDULE_EXACT_ALARM',
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.FOREGROUND_SERVICE',
        'android.permission.FOREGROUND_SERVICE_SPECIAL_USE'
      ],
      adaptiveIcon: {
        foregroundImage: './assets/icons/dark-foreground.png',
        monochromeImage: './assets/icons/dark-monochrome.png',
        backgroundColor: '#101322'
      },
      versionCode
    },
    plugins: [
      ['expo-awesome-app-icon', {icons:alternateIcons}],
      ['expo-notifications',{sounds:['./assets/sounds/rest_finished.wav']}],
      './plugins/withCorxpTimer',
      './plugins/withCorxpUpdates',
      // Masquer la barre de navigation dès l'ouverture de l'application Android.
      // Le geste système permet toujours de la faire réapparaître temporairement.
      ['expo-navigation-bar', { hidden: true }],
      // Ninja 1.10 (CMake 3.22.1) échoue sur les chemins C++ longs sous Windows.
      // CMake récent uniquement sur Windows : ne pas imposer cette version aux builds Linux.
      ['expo-build-properties', { android: isWindows ? { cmakeVersion: '3.31.6' } : {} }],
      // Exécuter la personnalisation du receiver après la génération Expo (mods LIFO).
      './plugins/withCorxpWidgetLaunch',
      [
        'expo-widgets',
        {
          enableAndroid: true,
          widgets: [
            {
              name: 'ProgressWidget',
              displayName: 'CorXP — Musculation',
              description: 'Niveau et XP du domaine Musculation',
              android: {
                targetCellWidth: 4,
                targetCellHeight: 2
              }
            },
            {
              name: 'EntretienProgressWidget',
              displayName: 'CorXP — Entretien',
              description: 'Niveau et XP du domaine Entretien',
              android: {
                targetCellWidth: 4,
                targetCellHeight: 2
              }
            },
            {
              name: 'GlobalProgressWidget',
              displayName: 'CorXP — Progression globale',
              description: 'Niveau global et expérience cumulée sur tous les domaines',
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
      deployment: 'local-first',
      changelog
    }
  }
};


