import React, { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { type ActivityEntry, type EntryExercise, type StrengthSet, type TimedSet, localCalendarDay, newId, isTimedSet } from '../domain/activity';
import { type Exercise, getExercise } from '../domain/exercises';
import { Action, ExercisePicker, type UiPalette } from './ExercisePicker';
import { ExerciseArt } from './Art';

type NumericEdit={title:string;value:string;onApply:(value:number)=>void;integer?:boolean};
function NumericPad({edit,onClose,p}:{edit:NumericEdit|null;onClose:()=>void;p:UiPalette}){
  const [value,setValue]=useState('');
  useEffect(()=>{if(edit)setValue(edit.value)},[edit]);
  if(!edit)return null;
  const apply=()=>{
    const n=Number(value.replace(',','.'));
    if(!Number.isFinite(n)||n<0||(edit.integer&&!Number.isSafeInteger(n))){Alert.alert('Valeur invalide','Saisis un nombre positif valide.');return;}
    edit.onApply(n);onClose();
  };
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={{flex:1,backgroundColor:'#0009',justifyContent:'center',padding:26}}>
      <View style={{backgroundColor:p.card,borderRadius:21,padding:20,gap:12}}>
        <Text style={{color:p.text,fontSize:21,fontWeight:'800'}}>{edit.title}</Text>
        <Text style={{color:p.accent,fontSize:34,textAlign:'center',fontWeight:'900'}}>{value||'0'}</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center'}}>
          {['1','2','3','4','5','6','7','8','9',',','0','⌫'].map(key=><Pressable key={key} accessibilityRole="button" onPress={()=>{
            if(key==='⌫')setValue(v=>v.slice(0,-1));
            else if(key===','){if(!edit.integer&&!value.includes(',')&&!value.includes('.'))setValue(v=>(v||'0')+',')}
            else setValue(v=>v.length>=9?v:v+key);
          }} style={{width:'30%',height:61,margin:'1.5%',borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:p.raised}}>
            <Text style={{color:p.text,fontSize:24,fontWeight:'700'}}>{key}</Text>
          </Pressable>)}
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between'}}><Action p={p} label="Annuler" onPress={onClose}/><Action p={p} accent label="Valider" onPress={apply}/></View>
      </View>
    </View>
  </Modal>;
}
function RestTimer({p}:{p:UiPalette}){
  const [remaining,setRemaining]=useState(60),[running,setRunning]=useState(false);
  const stamp=useRef<number|null>(null);
  useEffect(()=>{
    if(!running){stamp.current=null;return;}
    stamp.current=Date.now();
    const interval=setInterval(()=>{
      const now=Date.now(),elapsed=Math.floor((now-(stamp.current??now))/1000);
      if(elapsed>0){
        stamp.current=now;
        setRemaining(old=>Math.max(0,old-elapsed));
      }
    },500);
    return ()=>clearInterval(interval);
  },[running]);
  useEffect(()=>{if(remaining===0)setRunning(false)},[remaining]);
  const fmt=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;
  return <View style={{backgroundColor:p.card,padding:8,borderRadius:12,borderColor:p.line,borderWidth:1,flexDirection:'row',alignItems:'center',flexWrap:'wrap',justifyContent:'space-between'}}>
    <Text style={{color:p.accent,fontSize:19,fontWeight:'900',marginHorizontal:6}}>{fmt}</Text>
    {[1,2,3].map(n=><Action key={n} p={p} label={`${n}m`} small onPress={()=>{setRemaining(n*60);setRunning(false)}}/>)}
    <Action p={p} label={running?'Ⅱ':'▶'} small onPress={()=>setRunning(!running&&remaining>0)}/>
    <Action p={p} label="↺" small onPress={()=>{setRunning(false);setRemaining(60)}}/>
  </View>;
}
export function EntryScreen({p,bodyweightKg,previous,onCommit,onCancel,favorites,onToggleFavorite,recents}:{p:UiPalette;bodyweightKg:number;previous:ActivityEntry[];onCommit:(entry:ActivityEntry)=>void;onCancel:()=>void;favorites:string[];onToggleFavorite:(id:string)=>void;recents:string[]}){
  const [items,setItems]=useState<EntryExercise[]>([]);
  const [picking,setPicking]=useState(true),[edit,setEdit]=useState<NumericEdit|null>(null),[busy,setBusy]=useState(false);
  const updateItem=(id:string,fn:(item:EntryExercise)=>EntryExercise)=>setItems(prev=>prev.map(item=>item.id===id?fn(item):item));
  const updateSet=(itemId:string,setId:string,modify:(s:StrengthSet|TimedSet)=>StrengthSet|TimedSet)=>updateItem(itemId,item=>({...item,sets:item.sets.map(set=>set.id===setId?modify(set):set)}));
  const defaultSet=(ex:Exercise):StrengthSet|TimedSet=>{
    const current=items.slice().reverse().find(i=>i.exerciseId===ex.id&&i.sets.length);
    const recent=previous.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
      .flatMap(e=>e.items.slice().reverse()).find(i=>i.exerciseId===ex.id&&i.sets.length);
    const prior=(current??recent)?.sets.at(-1);
    if(ex.kind==='cardio'||ex.kind==='timed')return {id:newId(),seconds:prior&&isTimedSet(prior)?prior.seconds:60,...(ex.kind==='cardio'?{intensity:prior&&isTimedSet(prior)?(prior.intensity??'medium'):'medium'}:{})} as TimedSet;
    return {id:newId(),reps:prior&&!isTimedSet(prior)?prior.reps:10,weightKg:prior&&!isTimedSet(prior)?prior.weightKg:ex.kind==='bodyweight'?0:20};
  };
  const addExercise=(ex:Exercise)=>{
    setItems(old=>[...old,{id:newId(),exerciseId:ex.id,sets:[defaultSet(ex)]}]);
    setPicking(false);
  };
  const adjust=(itemId:string,s:StrengthSet|TimedSet,field:'reps'|'weightKg'|'seconds',step:number)=>
    updateSet(itemId,s.id,x=>({...x,[field]:Math.max(field==='reps'?1:0,Number(x[field as keyof typeof x]??0)+step)}));
  const numeric=(itemId:string,s:StrengthSet|TimedSet,field:'reps'|'weightKg'|'seconds',unit:string)=>{
    const val=Number(s[field as keyof typeof s]??0);
    setEdit({title:`Modifier ${unit}`,value:String(field==='seconds'?val/60:val),integer:field==='reps',onApply:n=>
      updateSet(itemId,s.id,x=>({...x,[field]:field==='seconds'?Math.round(n*60):n}))});
  };
  const numberControl=(itemId:string,s:StrengthSet|TimedSet,field:'reps'|'weightKg'|'seconds',label:string,step:number)=>{
    const val=Number(s[field as keyof typeof s]??0),shown=field==='seconds'?val/60:val;
    return <View style={{alignItems:'center',flex:1}}>
      <Text style={{color:p.muted,fontSize:11,marginBottom:3}}>{label}</Text>
      <View style={{flexDirection:'row',alignItems:'center'}}>
        <Action p={p} small label="−" onPress={()=>adjust(itemId,s,field,-step)}/>
        <Pressable accessibilityRole="button" accessibilityLabel={`Éditer ${label}`} onPress={()=>numeric(itemId,s,field,label)} style={{paddingHorizontal:7,paddingVertical:13,minWidth:41,alignItems:'center'}}>
          <Text style={{color:p.text,fontSize:17,fontWeight:'800'}}>{Math.round(shown*100)/100}</Text>
        </Pressable>
        <Action p={p} small label="+" onPress={()=>adjust(itemId,s,field,step)}/>
      </View>
    </View>;
  };
  const commit=()=>{
    if(busy)return;
    if(!Number.isFinite(bodyweightKg)||bodyweightKg<=0){Alert.alert('Profil','Renseigne un poids valide dans ton profil.');return;}
    const active=items.map(i=>({...i,sets:i.sets.filter(s=>isTimedSet(s)?s.seconds>0:s.reps>0)})).filter(i=>i.sets.length);
    if(!active.length){Alert.alert('Saisie vide','Ajoute un exercice et au moins une série.');return;}
    const now=new Date();
    const entry:ActivityEntry={id:newId(),createdAt:now.toISOString(),localDay:localCalendarDay(now),bodyweightKg,items:active};
    setBusy(true);
    try{onCommit(entry);}catch(err){setBusy(false);Alert.alert('Erreur d’enregistrement',String(err));}
  };
  return <View style={{gap:12}}>
    <RestTimer p={p}/>
    <Text style={{color:p.text,fontSize:24,fontWeight:'900',marginTop:10}}>Nouvelle saisie</Text>
    <Text style={{color:p.muted}}>Tu peux enregistrer plusieurs saisies dans la journée. Elles formeront une seule séance dans l’historique.</Text>
    {items.map(item=>{
      const ex=getExercise(item.exerciseId)!;
      return <View key={item.id} style={{backgroundColor:p.card,borderRadius:17,borderWidth:1,borderColor:p.line,padding:12,marginBottom:5}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:12}}>
          <ExerciseArt id={ex.id} label={ex.name} kind={ex.kind} size={51} accent={p.accent} ink={p.text}/>
          <View style={{flex:1}}><Text style={{color:p.text,fontSize:16,fontWeight:'800'}}>{ex.name}</Text>
            {ex.kind==='bodyweight'?<Text style={{color:p.muted,fontSize:11}}>Charge : {Math.round(bodyweightKg*(ex.bodyweightFraction??1)*10)/10} kg de poids corporel + lest</Text>:null}
          </View>
          <Pressable onPress={()=>onToggleFavorite(ex.id)} style={{padding:6}}><Text style={{color:p.accent,fontSize:23}}>{favorites.includes(ex.id)?'★':'☆'}</Text></Pressable>
          <Pressable onPress={()=>setItems(old=>old.filter(i=>i.id!==item.id))} style={{padding:6}}><Text style={{color:p.muted,fontSize:20}}>×</Text></Pressable>
        </View>
        {item.sets.map((set,index)=><View key={set.id} style={{paddingVertical:7,borderTopWidth:index?1:0,borderColor:p.line}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
            <Text style={{color:p.muted,fontWeight:'700'}}>#{index+1}</Text>
            <Pressable onPress={()=>updateItem(item.id,it=>({...it,sets:it.sets.filter(s=>s.id!==set.id)}))} style={{padding:6}}>
              <Text style={{color:p.muted}}>Suppr.</Text>
            </Pressable>
          </View>
          <View style={{flexDirection:'row',justifyContent:'space-around',alignItems:'center'}}>
            {isTimedSet(set)?<>
              {numberControl(item.id,set,'seconds','Minutes',30)}
              {ex.kind==='cardio'?<View style={{flex:1}}>
                <Text style={{color:p.muted,fontSize:11,textAlign:'center'}}>Intensité</Text>
                <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center'}}>
                  {(['low','medium','high'] as const).map((intensity)=><Pressable key={intensity}
                    onPress={()=>updateSet(item.id,set.id,s=>({...s,intensity}))}
                    style={{padding:7,backgroundColor:(set.intensity??'medium')===intensity?p.accent:p.raised,margin:2,borderRadius:7}}>
                    <Text style={{fontSize:11,fontWeight:'700',color:(set.intensity??'medium')===intensity?p.bg:p.text}}>
                      {{low:'Bas',medium:'Moyen',high:'Haut'}[intensity]}
                    </Text>
                  </Pressable>)}
                </View>
              </View>:null}
            </>:<>
              {numberControl(item.id,set,'reps','Répétitions',1)}
              {numberControl(item.id,set,'weightKg',ex.kind==='bodyweight'?'Lest (kg)':'Charge (kg)',2.5)}
            </>}
          </View>
        </View>)}
        <Action label="+ Ajouter une série" p={p} onPress={()=>updateItem(item.id,it=>({...it,sets:[...it.sets,defaultSet(ex)]}))}/>
      </View>;
    })}
    {picking?<View style={{backgroundColor:p.card,borderRadius:16,padding:13}}>
      <Text style={{color:p.text,fontSize:16,fontWeight:'800',marginBottom:10}}>Choisir un exercice</Text>
      <ExercisePicker p={p} onChoose={addExercise} favorites={favorites} recent={recents}/>
      {items.length>0?<View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:10}}><Text style={{color:p.muted}}>← Zones pour changer de catégorie</Text><Action p={p} label="Annuler" onPress={()=>setPicking(false)}/></View>:null}
    </View>:<Action p={p} label="+ Ajouter un exercice" onPress={()=>setPicking(true)}/>}
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <View style={{flex:1}}><Action p={p} label="Annuler" onPress={onCancel}/></View>
      {items.length>0?<View style={{flex:1}}><Action p={p} accent label={busy?'Enregistrement…':'Valider'} onPress={commit}/></View>:null}
    </View>
    <NumericPad edit={edit} onClose={()=>setEdit(null)} p={p}/>
  </View>;
}
