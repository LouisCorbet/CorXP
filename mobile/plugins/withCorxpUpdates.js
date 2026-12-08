const {withMainApplication,withDangerousMod,withAndroidManifest}=require('expo/config-plugins');
const fs=require('node:fs');
const path=require('node:path');
module.exports=function(config){
  config=withMainApplication(config,c=>{
    const marker='PackageList(this).packages.apply {';
    if(!c.modResults.contents.includes('add(CorxpUpdatesPackage())')){
      if(!c.modResults.contents.includes(marker))throw new Error('CorXP : intégration mises à jour introuvable');
      c.modResults.contents=c.modResults.contents.replace(marker,marker+'\n          add(CorxpUpdatesPackage())');
    }
    return c;
  });
  config=withAndroidManifest(config,c=>{
    const app=c.modResults.manifest.application[0];
    app.provider??=[];
    const authority=c.android.package+'.updates';
    if(!app.provider.some(x=>x.$['android:authorities']===authority))app.provider.push({
      $:{'android:name':'androidx.core.content.FileProvider','android:authorities':authority,'android:exported':'false','android:grantUriPermissions':'true'},
      'meta-data':[{$:{'android:name':'android.support.FILE_PROVIDER_PATHS','android:resource':'@xml/corxp_update_paths'}}]
    });
    return c;
  });
  return withDangerousMod(config,['android',async c=>{
    const root=path.join(c.modRequest.platformProjectRoot,'app/src/main');
    const target=path.join(root,'java',...c.android.package.split('.'));
    fs.mkdirSync(target,{recursive:true});
    fs.writeFileSync(path.join(target,'CorxpUpdatesPackage.kt'),fs.readFileSync(path.join(__dirname,'native/CorxpUpdatesPackage.kt'),'utf8').replace('package fr.louiscorbet.corxp','package '+c.android.package));
    fs.mkdirSync(path.join(root,'res/xml'),{recursive:true});
    fs.writeFileSync(path.join(root,'res/xml/corxp_update_paths.xml'),'<paths xmlns:android="http://schemas.android.com/apk/res/android"><cache-path name="updates" path="corxp-updates/" /></paths>');
    return c;
  }]);
};
