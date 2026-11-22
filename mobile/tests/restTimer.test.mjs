import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Exercise the actual service with native boundaries stubbed: no simulator or real alarms in unit tests.
function service({granted=true,requested=true,exact=true,scheduleError=false,overlay=false,overlayAllowed=true}={}){
  const calls=[],drafts=new Map();
  const notifications={
    AndroidImportance:{MAX:7},AndroidAudioUsage:{ALARM:4},AndroidAudioContentType:{SONIFICATION:4},
    SchedulableTriggerInputTypes:{DATE:'date'},
    setNotificationChannelAsync:async(id,channel)=>calls.push(['channel',id,channel]),
    getPermissionsAsync:async()=>({granted}),requestPermissionsAsync:async()=>({granted:requested}),
    scheduleNotificationAsync:async request=>{if(scheduleError)throw Error('schedule failed');calls.push(['schedule',request])},
    cancelScheduledNotificationAsync:async id=>calls.push(['cancel',id])
  };
  const modules={
    'expo-notifications':notifications,
    'react-native':{Platform:{OS:'android'},Alert:{alert:(...args)=>calls.push(['alert',...args])},NativeModules:{CorxpTimerPermissions:{
      ensurePermission:async()=>exact,
      ...(overlay?{
        syncOverlay:async deadline=>calls.push(['overlay',deadline]),
        canDrawOverlay:async()=>overlayAllowed,
        openOverlaySettings:async()=>calls.push(['overlay-settings']),
      }:{})
    }}},
    '../data/draftStore':{loadDraft:key=>drafts.get(key)??null,saveDraft:(key,value)=>drafts.set(key,value)}
  };
  const source=ts.transpileModule(fs.readFileSync(new URL('../src/services/restTimer.ts',import.meta.url),'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText;
  const exports={};
  vm.runInNewContext(source,{exports,require:name=>{assert.ok(modules[name],name);return modules[name]},Date});
  return {...exports,calls,drafts};
}

test('alarme native exacte avec son embarqué et usage audio alarme',async()=>{
  const s=service();await s.ensureRestTimerPermissions();
  const deadline=Date.now()+60000;
  await s.scheduleRestTimer(deadline);
  const channel=s.calls.find(c=>c[0]==='channel')[2];
  assert.equal(channel.sound,'rest_finished.wav');assert.equal(channel.audioAttributes.usage,4);
  const request=s.calls.find(c=>c[0]==='schedule')[1];
  assert.equal(request.trigger.date.getTime(),deadline);
  assert.equal(request.trigger.delivery,'alarmClock');
  assert.equal(request.content.sound,'rest_finished.wav');
  assert.equal(s.drafts.get('rest-timer-deadline'),deadline);
});

test('prolonger remplace le même identifiant et reset ne touche qu’au minuteur',async()=>{
  const s=service();await s.scheduleRestTimer(100000);await s.scheduleRestTimer(130000);await s.scheduleRestTimer(null);
  const schedules=s.calls.filter(c=>c[0]==='schedule').map(c=>c[1]);
  assert.equal(schedules[0].identifier,schedules[1].identifier);
  assert.equal(schedules[1].trigger.date.getTime(),130000);
  const cancels=s.calls.filter(c=>c[0]==='cancel');
  assert.equal(cancels.length,1);assert.equal(cancels[0][1],schedules[0].identifier);
  assert.equal(s.drafts.get('rest-timer-deadline'),null);
});

test('refus de notifications ou d’alarmes exactes est signalé sans lancer de faux compte à rebours',async()=>{
  for(const options of [{granted:false,requested:false},{exact:false}]){
    const s=service(options);await assert.rejects(s.ensureRestTimerPermissions(),/Autorise/);
    assert.equal(s.drafts.size,0);assert.ok(!s.calls.some(c=>c[0]==='schedule'));
  }
});

test('échec de programmation ne remplace pas la date sauvegardée',async()=>{
  const s=service({scheduleError:true});
  await assert.rejects(s.scheduleRestTimer(Date.now()+60000),/schedule failed/);
  assert.equal(s.drafts.size,0);
});

test('le chrono flottant reçoit la même échéance que l’alarme et disparaît au reset',async()=>{
  const s=service({overlay:true});
  const deadline=Date.now()+60000;
  await s.scheduleRestTimer(deadline);
  await s.scheduleRestTimer(null);
  assert.deepEqual(s.calls.filter(call=>call[0]==='overlay'),[['overlay',deadline],['overlay',0]]);
});

test('l’autorisation de superposition est facultative et proposée une seule fois',async()=>{
  const s=service({overlay:true,overlayAllowed:false});
  const deadline=Date.now()+60000;
  await s.scheduleRestTimer(deadline);
  await Promise.resolve();
  await s.scheduleRestTimer(deadline+30000);
  await Promise.resolve();
  assert.equal(s.calls.filter(call=>call[0]==='alert').length,1);
  assert.equal(s.calls.filter(call=>call[0]==='schedule').length,2);
  assert.equal(s.drafts.get('rest-timer-deadline'),deadline+30000);
});
