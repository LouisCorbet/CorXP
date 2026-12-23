import { estimateExerciseCalories } from '../domain/calories';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { type ActivityEntry, type EntryExercise, type StrengthSet, type TimedSet, localCalendarDay, newId, isTimedSet, calculateEntry } from '../domain/activity';
import { type Exercise, getExercise } from '../domain/exercises';
import { Action, ExercisePicker, type UiPalette } from './ExercisePicker';
import { ExerciseArt } from './Art';
import { LOAD_CONVENTIONS } from '../domain/exerciseReferences';
import { lastExerciseSets, type EntryTemplate } from '../domain/entryDraft';
import { loadDraft, saveDraft } from '../data/draftStore';

type NumericEdit={title:string;value:string;onApply:(value:number)=>void;integer?:boolean};
function NumericPad({edit,onClose,p}:{edit:NumericEdit|null;onClose:()=>void;p:UiPalette}){
  const [value,setValue]=useState('');
  const [replace,setReplace]=useState(true);
  useEffect(()=>{if(edit){setValue(edit.value);setReplace(true);}},[edit]);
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
            if(key===','&&edit.integer)return;
            if(replace){
              setReplace(false);
              setValue(key==='⌫'?'':key===','?'0,':key);
              return;
            }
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
export function EntryScreen({p,bodyweightKg,previous,onCommit,onCancel,favorites,onToggleFavorite,recents,editing,draftKey,template,onSaveTemplate,onLoadTemplate,sourceName}:{p:UiPalette;bodyweightKg:number;previous:ActivityEntry[];onCommit:(entry:ActivityEntry)=>void;onCancel:()=>void;favorites:string[];onToggleFavorite:(id:string)=>void;recents:string[];editing?:ActivityEntry|null;draftKey:string;template?:EntryTemplate;onSaveTemplate?:(template:EntryTemplate)=>void;onLoadTemplate?:()=>void;sourceName?:string}){
  const [items,setItemsState]=useState<EntryExercise[]>(()=>loadDraft<EntryExercise[]>(draftKey)??editing?.items??template?.items??[]);
  const [picking,setPicking]=useState(()=>!editing&&!(loadDraft<EntryExercise[]>(draftKey)??template?.items)?.length),[edit,setEdit]=useState<NumericEdit|null>(null),[busy,setBusy]=useState(false);
  const [templateName,setTemplateName]=useState(template?.name??'');
  const itemsRef=useRef(items);
  const setItems=(update:EntryExercise[]|((old:EntryExercise[])=>EntryExercise[]))=>{
    const next=typeof update==='function'?update(itemsRef.current):update;
    saveDraft(draftKey,next);itemsRef.current=next;setItemsState(next);
  };
  const updateItem=(id:string,fn:(item:EntryExercise)=>EntryExercise)=>setItems(prev=>prev.map(item=>item.id===id?fn(item):item));
  const updateSet=(itemId:string,setId:string,modify:(s:StrengthSet|TimedSet)=>StrengthSet|TimedSet)=>updateItem(itemId,item=>({...item,sets:item.sets.map(set=>set.id===setId?modify(set):set)}));
  const defaultSet=(ex:Exercise):StrengthSet|TimedSet=>{
    const current=items.slice().reverse().find(i=>i.exerciseId===ex.id&&i.sets.length);
    const recent=previous.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
      .flatMap(e=>e.items.slice().reverse()).find(i=>i.exerciseId===ex.id&&i.sets.length);
    const prior=(current??recent)?.sets.at(-1);
    if(ex.kind==='cardio'||ex.kind==='timed')return {id:newId(),seconds:prior&&isTimedSet(prior)?prior.seconds:60,...(ex.kind==='cardio'?{intensity:prior&&isTimedSet(prior)?(prior.intensity??'medium'):'medium'}:{})} as TimedSet;
    return {id:newId(),reps:prior&&!isTimedSet(prior)?prior.reps:ex.reference.unit==='kg'?ex.reference.repetitions:10,weightKg:prior&&!isTimedSet(prior)?prior.weightKg:ex.kind==='bodyweight'?0:ex.reference.value};
  };
  const addExercise=(ex:Exercise)=>{
    setItems(old=>[...old,{id:newId(),exerciseId:ex.id,sets:lastExerciseSets(previous,ex.id)??[defaultSet(ex)]}]);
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
    return <View style={{alignItems:'center',flex:1,minWidth:74}}>
      <Text style={{color:p.muted,fontSize:10,marginBottom:1}}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Augmenter ${label}`}
        onPress={()=>adjust(itemId,s,field,step)} style={({pressed})=>({backgroundColor:pressed?p.line:p.raised,borderRadius:7,minWidth:66,alignItems:'center',paddingVertical:3})}>
        <Text style={{color:p.accent,fontWeight:'900',fontSize:15}}>+</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Éditer ${label}`} onPress={()=>numeric(itemId,s,field,label)}
        style={{paddingVertical:3,paddingHorizontal:4,minWidth:66,alignItems:'center'}}>
        <Text style={{color:p.text,fontSize:16,fontWeight:'900'}}>{Math.round(shown*100)/100}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Diminuer ${label}`}
        onPress={()=>adjust(itemId,s,field,-step)} style={({pressed})=>({backgroundColor:pressed?p.line:p.raised,borderRadius:7,minWidth:66,alignItems:'center',paddingVertical:3})}>
        <Text style={{color:p.accent,fontWeight:'900',fontSize:15}}>−</Text>
      </Pressable>
    </View>;
  };
  const xpForItem=(item:EntryExercise)=>{
    try{return calculateEntry({id:'preview',createdAt:'',localDay:'',bodyweightKg:editing?.bodyweightKg??bodyweightKg,items:[item]}).domainXp}
    catch{return 0}
  };
  const commit=()=>{
    if(busy)return;
    if(!Number.isFinite(bodyweightKg)||bodyweightKg<=0){Alert.alert('Profil','Renseigne un poids valide dans ton profil.');return;}
    const active=items.map(i=>({...i,sets:i.sets.filter(s=>isTimedSet(s)?s.seconds>0:s.reps>0)})).filter(i=>i.sets.length);
    if(!active.length){Alert.alert('Saisie vide','Ajoute un exercice et au moins une série.');return;}
    const name=templateName.trim();
    if(template&&!name){Alert.alert('Nom requis','Donne un nom à ta saisie type.');return;}
    const now=new Date();
    const entry:ActivityEntry=editing?{...editing,items:active}:{id:newId(),createdAt:now.toISOString(),localDay:localCalendarDay(now),bodyweightKg,items:active};
    setBusy(true);
    try{
      if(template&&onSaveTemplate){
        calculateEntry(entry);
        onSaveTemplate({...template,name,items:active});
      }else onCommit(entry);
    }catch(err){setBusy(false);Alert.alert('Erreur d’enregistrement',String(err));}
  };
  const confirmCancel=()=>Alert.alert(template?'Annuler les modifications de la saisie type ?':'Annuler la saisie ?',editing||template?'Les modifications non enregistrées seront perdues.':'Toutes les séries non enregistrées seront perdues.',[
    {text:'Continuer la saisie',style:'cancel'},
    {text:'Annuler la saisie',style:'destructive',onPress:onCancel}
  ]);
  return <View style={{gap:12}}>
    {template?<TextInput value={templateName} onChangeText={setTemplateName} placeholder="Nom de la saisie type"
      accessibilityLabel="Nom de la saisie type" placeholderTextColor={p.muted}
      style={{color:p.text,backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:12,padding:12}}/>:null}
    {onLoadTemplate?<Action p={p} label="Charger avec une saisie type" onPress={onLoadTemplate}/>:null}
    {sourceName?<Text style={{color:p.muted}}>Saisie type utilisée : {sourceName}</Text>:null}

    {items.map(item=>{
      const ex=getExercise(item.exerciseId)!;
      return <View key={item.id} style={{backgroundColor:p.card,borderRadius:17,borderWidth:1,borderColor:p.line,padding:12,marginBottom:5}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:12}}>
          <ExerciseArt id={ex.id} label={ex.name} kind={ex.kind} size={51} accent={p.accent} ink={p.text}/>
          <View style={{flex:1}}><Text style={{color:p.text,fontSize:16,fontWeight:'800'}}>{ex.name}</Text>
            <Text style={{color:p.accent,fontSize:12,fontWeight:'900',marginTop:3}}>+{xpForItem(item).toLocaleString('fr-FR',{maximumFractionDigits:2})} XP · ≈ {Math.round(estimateExerciseCalories(item,editing?.bodyweightKg??bodyweightKg))} kcal</Text>
            {ex.reference.unit==='kg'?<Text style={{color:p.muted,fontSize:11,marginTop:3}}>{LOAD_CONVENTIONS[ex.reference.convention]} · étalon {ex.reference.repetitions} × {ex.reference.value} kg</Text>:null}
            {ex.kind==='bodyweight'?<Text style={{color:p.muted,fontSize:11}}>Charge : {Math.round(bodyweightKg*(ex.bodyweightFraction??1)*10)/10} kg de poids corporel + lest</Text>:null}
          </View>
          <Pressable onPress={()=>onToggleFavorite(ex.id)} style={{padding:6}}><Text style={{color:p.accent,fontSize:23}}>{favorites.includes(ex.id)?'★':'☆'}</Text></Pressable>
          <Pressable disabled={!!editing} onPress={()=>setItems(old=>old.filter(i=>i.id!==item.id))} style={{padding:6,opacity:editing?0:1}}><Text style={{color:p.muted,fontSize:20}}>×</Text></Pressable>
        </View>
        {item.sets.map((set,index)=><View key={set.id} style={{borderTopWidth:index?1:0,borderColor:p.line,paddingVertical:5,flexDirection:'row',alignItems:'center',gap:4}}>
          <Text style={{color:p.muted,fontWeight:'800',width:27}}>#{index+1}</Text>
          {isTimedSet(set)?<>
            {numberControl(item.id,set,'seconds','Minutes',60)}
            {ex.kind==='cardio'?<View style={{flex:1,justifyContent:'center'}}>
              <Text style={{color:p.muted,fontSize:10,textAlign:'center'}}>Intensité</Text>
              <View style={{flexDirection:'row',justifyContent:'center',flexWrap:'wrap'}}>
                {(['low','medium','high'] as const).map(intensity=><Pressable key={intensity}
                  onPress={()=>updateSet(item.id,set.id,s=>({...s,intensity}))}
                  style={{paddingHorizontal:7,paddingVertical:8,backgroundColor:(set.intensity??'medium')===intensity?p.accent:p.raised,margin:2,borderRadius:7}}>
                  <Text style={{fontSize:10,fontWeight:'800',color:(set.intensity??'medium')===intensity?p.bg:p.text}}>
                    {{low:'Bas',medium:'Moy',high:'Haut'}[intensity]}
                  </Text>
                </Pressable>)}
              </View>
            </View>:null}
          </>:<>
            {numberControl(item.id,set,'reps','Reps',1)}
            {numberControl(item.id,set,'weightKg',ex.kind==='bodyweight'?'Lest (kg)':'Charge (kg)',1)}
          </>}
          <Pressable accessibilityLabel={`Supprimer série ${index+1}`} onPress={()=>updateItem(item.id,it=>({...it,sets:it.sets.filter(s=>s.id!==set.id)}))}
            style={{padding:8}}><Text style={{color:p.muted,fontSize:19}}>×</Text></Pressable>
        </View>)}
        <Action label="+ Ajouter une série" p={p} onPress={()=>updateItem(item.id,it=>({...it,sets:[...it.sets,defaultSet(ex)]}))}/>
      </View>;
    })}
    {!editing&&picking?<View style={{backgroundColor:p.card,borderRadius:16,padding:13}}>
      <Text style={{color:p.text,fontSize:16,fontWeight:'800',marginBottom:10}}>Choisir un exercice</Text>
      <ExercisePicker p={p} onChoose={addExercise} onCancel={()=>setPicking(false)} favorites={favorites} recent={recents}/>

    </View>:!editing?<Action p={p} label="+ Ajouter un exercice" onPress={()=>setPicking(true)}/>:null}
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <View style={{flex:1,marginRight:4}}><Pressable onPress={confirmCancel}
  style={({pressed})=>({backgroundColor:pressed?'#8D2020':'#B52B37',paddingVertical:13,paddingHorizontal:5,borderRadius:11,alignItems:'center'})}>
  <Text style={{color:'#FFFFFF',fontWeight:'900',fontSize:13}}>{template?'Annuler':'Annuler la saisie'}</Text>
</Pressable></View>
      {items.length>0?<View style={{flex:1}}><Action p={p} accent label={busy?'Enregistrement…':template?'Enregistrer la saisie type':editing?'Enregistrer':'Valider'} onPress={commit}/></View>:null}
    </View>
    <NumericPad edit={edit} onClose={()=>setEdit(null)} p={p}/>
  </View>;
}


