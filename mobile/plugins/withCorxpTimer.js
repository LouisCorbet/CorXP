const {withMainApplication,withDangerousMod}=require('expo/config-plugins');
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
  return withDangerousMod(config,['android',async config=>{
    const target=path.join(config.modRequest.platformProjectRoot,'app/src/main/java',...config.android.package.split('.'));
    fs.mkdirSync(target,{recursive:true});
    const source=fs.readFileSync(path.join(__dirname,'native/CorxpTimerPackage.kt'),'utf8')
      .replace('package fr.louiscorbet.corxp','package '+config.android.package);
    fs.writeFileSync(path.join(target,'CorxpTimerPackage.kt'),source);
    return config;
  }]);
};
