import * as Notifications from 'expo-notifications';
import { NativeModules, Platform } from 'react-native';
import { saveDraft } from '../data/draftStore';

const CHANNEL='corxp-rest-timer-v1';
const IDENTIFIER='corxp-rest-timer';

/** Native scheduling keeps the sound independent of the JS runtime and lock screen. */
export async function ensureRestTimerPermissions():Promise<void>{
    if(Platform.OS==='android')await Notifications.setNotificationChannelAsync(CHANNEL,{
      name:'Minuteur de repos',importance:Notifications.AndroidImportance.MAX,
      sound:'rest_finished.wav',enableVibrate:true,vibrationPattern:[0,400,150,400],
      audioAttributes:{usage:Notifications.AndroidAudioUsage.ALARM,
        contentType:Notifications.AndroidAudioContentType.SONIFICATION}
    });
    const permissions=await Notifications.getPermissionsAsync();
    if(!permissions.granted&&!(await Notifications.requestPermissionsAsync()).granted)
      throw new Error('Autorise les notifications pour entendre la fin du minuteur, même écran verrouillé.');
    if(Platform.OS==='android'){
      const native=NativeModules.CorxpTimerPermissions as {ensurePermission:()=>Promise<boolean>}|undefined;
      if(!native)throw new Error('Installe une compilation Android de CorXP pour activer la sonnerie écran verrouillé.');
      if(!await native.ensurePermission())
        throw new Error('Autorise « Alarmes et rappels » pour que le minuteur sonne à l’heure prévue.');
    }
}

/** Reusing the identifier replaces the native alarm; reset cancels only this alarm. */
export async function scheduleRestTimer(deadline:number|null):Promise<void>{
  if(deadline===null)await Notifications.cancelScheduledNotificationAsync(IDENTIFIER);
  if(deadline!==null)await Notifications.scheduleNotificationAsync({
    identifier:IDENTIFIER,
    content:{title:'Repos terminé !',body:'Le minuteur est arrivé à zéro.',sound:'rest_finished.wav',
      data:{corxpRestTimer:true}},
    trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(deadline),
      ...(Platform.OS==='android'?{channelId:CHANNEL,delivery:'alarmClock' as const}:{})}
  });
  saveDraft('rest-timer-deadline',deadline);
}
