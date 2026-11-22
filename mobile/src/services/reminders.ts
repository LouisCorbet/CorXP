import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ReminderSettings } from '../data/activityStore';

const CHANNEL = 'corxp-motivation';
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

/** Programme localement les notifications hebdomadaires sans serveur. */
export async function scheduleMotivation(settings:ReminderSettings, level:number):Promise<void> {
  if(settings.enabled) {
    if(Platform.OS==='android') await Notifications.setNotificationChannelAsync(CHANNEL,{
      name:'Motivation CorXP',importance:Notifications.AndroidImportance.DEFAULT
    });
    const permissions=await Notifications.getPermissionsAsync();
    if(!permissions.granted) {
      const requested=await Notifications.requestPermissionsAsync();
      if(!requested.granted) throw new Error('Autorise les notifications pour activer les rappels.');
    }
  }
  const existing=await Notifications.getAllScheduledNotificationsAsync();
  for(const notification of existing){
    if(notification.content.data?.corxpReminder===true)
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
  }
  if(!settings.enabled)return;
  for(const weekday of settings.weekdays) {
    await Notifications.scheduleNotificationAsync({
      content:{
        title:'CorXP · Niveau '+level,
        body:'Ton niveau '+level+' est une étape, pas une limite. Une nouvelle séance te rapproche du prochain !',
        data:{corxpReminder:true}
      },
      trigger:{
        type:Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour:settings.hour,
        minute:settings.minute,
        ...(Platform.OS==='android'?{channelId:CHANNEL}:{})
      }
    });
  }
}

const CHALLENGE_CHANNEL='corxp-challenges';
export type ChallengeReminder='daily'|'weekly';

export async function scheduleChallengeReminder(kind:ChallengeReminder,settings:ReminderSettings):Promise<void>{
  if(settings.enabled){
    if(Platform.OS==='android')await Notifications.setNotificationChannelAsync(CHALLENGE_CHANNEL,{
      name:'Défis CorXP',importance:Notifications.AndroidImportance.DEFAULT,
    });
    const permission=await Notifications.getPermissionsAsync();
    if(!permission.granted&&!(await Notifications.requestPermissionsAsync()).granted){
      throw new Error('Autorise les notifications pour activer les rappels de défis.');
    }
  }
  const existing=(await Notifications.getAllScheduledNotificationsAsync())
    .filter(notification=>notification.content.data?.corxpChallengeReminder===kind);
  const added:string[]=[];
  try{
    if(settings.enabled){
      for(const weekday of settings.weekdays){
        added.push(await Notifications.scheduleNotificationAsync({
          content:{
            title:kind==='daily'?'CorXP · Défi 24 h':'CorXP · Défi hebdo',
            body:'Consulte ton défi Musculation en cours.',
            data:{corxpChallengeReminder:kind},
          },
          trigger:{
            type:Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday,hour:settings.hour,minute:settings.minute,
            ...(Platform.OS==='android'?{channelId:CHALLENGE_CHANNEL}:{}),
          },
        }));
      }
    }
  }catch(error){
    await Promise.allSettled(added.map(id=>Notifications.cancelScheduledNotificationAsync(id)));
    throw error;
  }
  for(const notification of existing){
    await Notifications.cancelScheduledNotificationAsync(notification.identifier);
  }
}
