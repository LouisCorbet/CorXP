const {withMainApplication,withDangerousMod,withAndroidManifest}=require('expo/config-plugins');
const fs=require('node:fs');
const path=require('node:path');

module.exports=function withCorxpTimer(config){
  config=withMainApplication(config,config=>{
    const marker='PackageList(this).packages.apply {';
    if(!config.modResults.contents.includes('add(CorxpTimerPackage())')){
      if(!config.modResults.contents.includes(marker))throw new Error('CorXP : point d’intégration du minuteur introuvable dans MainApplication.');
      config.modResults.contents=config.modResults.contents.replace(marker,marker+'\n          add(CorxpTimerPackage())');
    }
    return config;
  });
  config=withAndroidManifest(config,config=>{
    const app=config.modResults.manifest.application[0];
    app.service??=[];
    const name='.CorxpTimerOverlayService';
    if(!app.service.some(service=>service.$['android:name']===name)){
      app.service.push({
        $:{'android:name':name,'android:exported':'false','android:foregroundServiceType':'specialUse'},
        property:[{$:{
          'android:name':'android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE',
          'android:value':'User-started workout rest countdown displayed over other apps until expiry'
        }}]
      });
    }
    return config;
  });
  return withDangerousMod(config,['android',async config=>{
    const target=path.join(config.modRequest.platformProjectRoot,'app/src/main/java',...config.android.package.split('.'));
    fs.mkdirSync(target,{recursive:true});
    for(const file of ['CorxpTimerPackage.kt','CorxpTimerOverlayService.kt']){
      const source=fs.readFileSync(path.join(__dirname,'native',file),'utf8')
        .replace('package fr.louiscorbet.corxp','package '+config.android.package);
      fs.writeFileSync(path.join(target,file),source);
    }
    return config;
  }]);
};
