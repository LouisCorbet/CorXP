import React, { useEffect, useRef, useState } from 'react';
import { Alert, PanResponder, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Action, type UiPalette } from './ExercisePicker';
import { loadDraft, saveDraft } from '../data/draftStore';
import { ensureRestTimerPermissions, scheduleRestTimer } from '../services/restTimer';

type Position={x:number;y:number;edge:'left'|'right'|null};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function RestTimer({p,entryVisible}:{p:UiPalette;entryVisible:boolean}){
  const {width,height}=useWindowDimensions();
  const [deadline,setDeadline]=useState<number|null>(()=>loadDraft<number>('rest-timer-deadline'));
  const [now,setNow]=useState(Date.now());
  const [busy,setBusy]=useState(false);
  const locked=useRef(false);
  const [position,setPosition]=useState<Position>(()=>loadDraft<Position>('rest-timer-position')??{x:12,y:140,edge:null});
  const origin=useRef(position);
  const compact=position.edge!==null;
  const timerWidth=compact?80:Math.min(310,width-24);
  const timerHeight=compact?48:110;
  const x=compact?(position.edge==='left'?0:width-timerWidth):clamp(position.x,0,width-timerWidth);
  const y=clamp(position.y,70,height-timerHeight-35);
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(id)},[]);
  const gestures=PanResponder.create({
    onMoveShouldSetPanResponder:(_,g)=>!compact&&(Math.abs(g.dx)>7||Math.abs(g.dy)>7),
    onPanResponderGrant:()=>{origin.current={x,y,edge:null}},
    onPanResponderMove:(_,g)=>setPosition({x:clamp(origin.current.x+g.dx,0,width-timerWidth),y:clamp(origin.current.y+g.dy,70,height-timerHeight-35),edge:null}),
    onPanResponderRelease:(_,g)=>{
      const nextX=clamp(origin.current.x+g.dx,0,width-timerWidth);
      const next:Position={x:nextX,y:clamp(origin.current.y+g.dy,70,height-timerHeight-35),
        edge:nextX<=22?'left':nextX>=width-timerWidth-22?'right':null};
      setPosition(next);saveDraft('rest-timer-position',next);
    },
    onPanResponderTerminate:()=>setPosition(origin.current)
  });
  const change=async(seconds:number|null)=>{
    if(locked.current)return;
    locked.current=true;setBusy(true);
    try{
      if(seconds!==null)await ensureRestTimerPermissions();
      const next=seconds===null?null:Math.max(Date.now(),deadline??0)+seconds*1000;
      await scheduleRestTimer(next);setDeadline(next);setNow(Date.now());
    }
    catch(e){Alert.alert('Minuteur',String(e))}
    finally{locked.current=false;setBusy(false)}
  };
  if(!entryVisible&&deadline===null&&!compact)return null;
  const remaining=deadline===null?0:Math.max(0,Math.ceil((deadline-now)/1000));
  const fmt=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;
  const expand=()=>{
    const next={x:position.edge==='right'?width-Math.min(310,width-24)-12:12,y,edge:null};
    setPosition(next);saveDraft('rest-timer-position',next);
  };
  return <View style={{position:'absolute',left:x,top:y,width:timerWidth,zIndex:50,elevation:12,
    backgroundColor:p.card,borderColor:p.accent,borderWidth:1,borderRadius:compact?14:18,padding:compact?7:9}}>
    <Pressable {...gestures.panHandlers} accessibilityRole="button"
      accessibilityLabel={compact?'Déplier le minuteur':'Glisser le minuteur vers un bord pour le réduire'}
      onPress={compact?expand:undefined} style={{alignItems:'center',padding:3}}>
      <Text style={{color:p.accent,fontSize:24,fontWeight:'900'}}>{fmt}</Text>
      {!compact?<Text style={{color:p.muted,fontSize:10}}>{busy?'Programmation…':'Glisser vers un bord pour réduire'}</Text>:null}
    </Pressable>
    {!compact?<View style={{flexDirection:'row',justifyContent:'center',opacity:busy?0.5:1}}>
      <Action p={p} small label="+1 min" onPress={()=>void change(60)}/>
      <Action p={p} small label="+30 s" onPress={()=>void change(30)}/>
      <Action p={p} small label="Reset" onPress={()=>void change(null)}/>
    </View>:null}
  </View>;
}
