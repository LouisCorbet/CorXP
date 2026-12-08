import React,{useEffect,useRef,useState} from 'react';
import {Alert,DeviceEventEmitter,NativeModules,Platform,Switch,Text,TextInput,View} from 'react-native';
import Constants from 'expo-constants';
import {loadDraft,saveDraft} from '../data/draftStore';
import {DEFAULT_UPDATE_SOURCE,normalizeSource,parseRelease,type AppRelease} from '../domain/appUpdates';
import {Action,type UiPalette} from './ExercisePicker';

const KEY='app-update-settings';
type Settings={source:string;automatic:boolean;ignored?:string};
const defaults:Settings={source:DEFAULT_UPDATE_SOURCE,automatic:true};
export function useAppUpdates(ready:boolean){
  const [settings,setSettings]=useState<Settings>(defaults);
  const [loaded,setLoaded]=useState(false);
  const [release,setRelease]=useState<AppRelease|null>(null);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState<number|null>(null);
  const lock=useRef(false);
  const current=Constants.expoConfig?.version??'';
  function persist(next:Settings){saveDraft(KEY,next);setSettings(next);}
  useEffect(()=>{
    if(!ready)return;
    try{const saved=loadDraft<Settings>(KEY);if(saved)setSettings({...defaults,...saved,source:normalizeSource(saved.source)});}
    catch(e){console.warn('CorXP réglages mises à jour',e);}
    setLoaded(true);
  },[ready]);
  useEffect(()=>{const sub=DeviceEventEmitter.addListener('CorxpUpdateProgress',(value:number)=>setProgress(value));return ()=>sub.remove();},[]);
  const initialCheck=useRef(false);
  useEffect(()=>{if(loaded&&!initialCheck.current){initialCheck.current=true;if(settings.automatic)void check(false);}},[loaded]);
  async function install(item:AppRelease){
    if(lock.current)return;
    lock.current=true;setBusy(true);setProgress(0);
    try{
      const native=Platform.OS==='android'?NativeModules.CorxpUpdates:undefined;
      if(!native)throw new Error('Une compilation Android récente est nécessaire.');
      const result=await native.downloadAndInstall(item.url,item.sha256);
      if(result==='permission'){setStatus('Autorise CorXP à installer des applications, puis relance l’installation.');Alert.alert('Autorisation Android','Après avoir autorisé CorXP, reviens dans Mises à jour et appuie de nouveau sur Télécharger et installer.');}
      else setStatus('Confirme l’installation dans Android.');
    }catch(e){setStatus(String(e));Alert.alert('Mise à jour impossible',String(e));}
    finally{lock.current=false;setBusy(false);setProgress(null);}
  }
  async function check(manual=true){
    if(lock.current||!current||Platform.OS!=='android')return;
    lock.current=true;setBusy(true);setStatus('Recherche en cours…');setRelease(null);
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch('https://api.github.com/repos/'+normalizeSource(settings.source)+'/releases/latest',{headers:{Accept:'application/vnd.github+json'},signal:controller.signal});
      if(!response.ok)throw new Error(response.status===404?'Dépôt privé, introuvable ou aucune release publique.':'GitHub HTTP '+response.status);
      const item=parseRelease(await response.json(),settings.source,current);
      setRelease(item);setStatus(item?'Version '+item.version+' disponible.':'CorXP est à jour.');
      if(item&&(manual||settings.ignored!==item.version)){
        Alert.alert('Mise à jour '+item.version,item.notes.slice(0,1800)||'Une nouvelle version de CorXP est disponible.',[
          {text:'Plus tard',style:'cancel'},
          {text:'Ignorer cette version',onPress:()=>persist({...settings,ignored:item.version})},
          {text:'Installer',onPress:()=>void install(item)}
        ]);
      }
    }catch(e){setStatus(String(e));if(manual)Alert.alert('Recherche impossible',String(e));}
    finally{clearTimeout(timeout);lock.current=false;setBusy(false);}
  }
  function changeSource(value:string){
    if(lock.current)return;
    try{persist({...settings,source:normalizeSource(value),ignored:undefined});setRelease(null);setStatus('Source enregistrée.');}
    catch(e){Alert.alert('Source invalide',String(e));}
  }
  return {settings,current,release,status,busy,progress,check,install,changeSource,setAutomatic:(automatic:boolean)=>persist({...settings,automatic})};
}
export function UpdateSettings({p,updates:u}:{p:UiPalette;updates:ReturnType<typeof useAppUpdates>}){
  const [source,setSource]=useState(u.settings.source);
  useEffect(()=>setSource(u.settings.source),[u.settings.source]);
  return <View style={{gap:10}}>
    <Text style={{color:p.text}}>Version installée : {u.current}</Text>
    <Text style={{color:p.text,fontWeight:'800'}}>Source GitHub</Text>
    <TextInput value={source} onChangeText={setSource} autoCapitalize="none" autoCorrect={false} editable={!u.busy} style={{color:p.text,borderColor:p.line,borderWidth:1,borderRadius:12,padding:12}}/>
    <Text style={{color:p.muted}}>Dépôt public au format propriétaire/dépôt ou URL GitHub.</Text>
    {!u.busy?<><Action p={p} label="Enregistrer la source" onPress={()=>u.changeSource(source)}/><Action p={p} label="Rétablir la source par défaut" onPress={()=>{setSource(DEFAULT_UPDATE_SOURCE);u.changeSource(DEFAULT_UPDATE_SOURCE);}}/></>:null}
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{color:p.text,flex:1}}>Recherche automatique au démarrage</Text><Switch disabled={u.busy} value={u.settings.automatic} onValueChange={u.setAutomatic}/></View>
    {!u.busy?<Action p={p} accent label="Rechercher des mises à jour" onPress={()=>void u.check()}/>:null}
    <Text style={{color:p.muted}}>{u.status}</Text>
    {u.release?<><Text style={{color:p.text,fontWeight:'800'}}>Version {u.release.version}</Text><Text style={{color:p.text}}>{u.release.notes}</Text>{!u.busy?<Action p={p} accent label="Télécharger et installer" onPress={()=>{if(u.release)void u.install(u.release);}}/>:null}</>:null}
    {u.progress!==null?<><View style={{height:8,backgroundColor:p.raised,borderRadius:4}}><View style={{height:8,width:`${u.progress}%`,backgroundColor:p.accent,borderRadius:4}}/></View><Text style={{color:p.muted}}>Téléchargement : {u.progress}%</Text></>:null}
  </View>;
}
