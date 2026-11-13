const {withDangerousMod}=require('expo/config-plugins');
const fs=require('node:fs');
const path=require('node:path');

// Expo Widgets génère le receiver à chaque prebuild ; ce plugin l'enrichit
// sans modifier directement node_modules ni supprimer l'intégration d'Expo.
module.exports=function withCorxpWidgetLaunch(config){
  return withDangerousMod(config,['android',async config=>{
    const packageName=config.android?.package;
    if(!packageName)throw new Error('CorXP : android.package requis pour le widget');
    for(const widgetName of ['ProgressWidget','GlobalProgressWidget']){
      const providerName=widgetName+'Provider';
      const target=path.join(config.modRequest.platformProjectRoot,'app','src','main','java',
        ...packageName.split('.'),providerName+'.kt');
      if(!fs.existsSync(target))throw new Error('CorXP : receiver Expo Widget non généré : '+target);
      const current=fs.readFileSync(target,'utf8');
      const signature=`class ${providerName} : ExpoWidgetsAppWidgetProvider("${widgetName}")`;
      if(!current.includes(signature))throw new Error('CorXP : receiver Expo modifié : '+providerName);
      const source=`package ${packageName}

import android.content.Context
import android.content.Intent
import expo.modules.widgets.ExpoWidgetsAppWidgetProvider

class ${providerName} : ExpoWidgetsAppWidgetProvider("${widgetName}") {
  override fun onReceive(context: Context, intent: Intent) {
    // Action "open" sur toute la carte, sans exécuter le runtime JS.
    if (intent.action == "expo.modules.widgets.ACTION_WIDGET_INTERACTION" &&
      intent.getStringExtra("expo.modules.widgets.extra.TARGET") == "open") {
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (launch != null) {
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        context.startActivity(launch)
      }
      return
    }
    super.onReceive(context, intent)
  }
}
`;
      fs.writeFileSync(target,source);
    }
    return config;
  }]);
};
