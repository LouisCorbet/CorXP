import React, { useEffect, useRef, useState } from 'react';
import { Alert, PanResponder, Pressable, Text, View, useWindowDimensions } from 'react-native';
import type { UiPalette } from './ExercisePicker';
import { loadDraft, saveDraft } from '../data/draftStore';
import { ensureRestTimerPermissions, scheduleRestTimer } from '../services/restTimer';

type Position={x:number;y:number;edge:'left'|'right'|null};
const HEIGHT=40;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(Math.max(min,max),n));
export function useRestTimer(){
  const [deadline,setDeadline]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  const locked=useRef(false);
  const change=async(seconds:number|null)=>{
    if(locked.current)return;
    locked.current=true;setBusy(true);
    try{
      if(seconds!==null)await ensureRestTimerPermissions();
      const next=seconds===null?null:Math.max(Date.now(),deadline??0)+seconds*1000;
      await scheduleRestTimer(next);setDeadline(next);
    }
    catch(e){Alert.alert('Minuteur',String(e))}
    finally{locked.current=false;setBusy(false)}
  };
  return {deadline,busy,change,restore:()=>setDeadline(loadDraft<number>('rest-timer-deadline'))};
}

export function RestTimer({p,timer,inline}:{p:UiPalette;timer:ReturnType<typeof useRestTimer>;inline:boolean}){
  const {width,height}=useWindowDimensions();
  const {deadline,busy,change}=timer;
  const [now,setNow]=useState(Date.now());
  const [position,setPosition]=useState<Position>(()=>loadDraft<Position>('rest-timer-position')??{x:12,y:140,edge:null});
  const [expanded,setExpanded]=useState(false);
  const origin=useRef(position);
  const compact=!inline&&!expanded;
  const expandedWidth=Math.min(310,width-24);
  const timerWidth=compact?80:expandedWidth;
  const edge=position.edge??'right';
  const x=compact?(edge==='left'?0:width-timerWidth):clamp(position.x,0,width-timerWidth);
  const y=clamp(position.y,70,height-HEIGHT-35);
  useEffect(()=>{
    if(deadline===null||deadline<=Date.now()){setExpanded(false);return;}
    setNow(Date.now());
    const id=setInterval(()=>{
      const current=Date.now();
      setNow(current);
      if(current>=deadline){clearInterval(id);setExpanded(false);}
    },250);
    return ()=>clearInterval(id);
  },[deadline]);
  // The responder survives both clock ticks and drag renders; callbacks read current geometry.
  const live=useRef({width,height,expandedWidth,x,y,compact});
  live.current={width,height,expandedWidth,x,y,compact};
  const gestures=useRef<ReturnType<typeof PanResponder.create>|null>(null);
  if(gestures.current===null)gestures.current=PanResponder.create({
    onStartShouldSetPanResponder:()=>false,
    // Capture movement over the whole bar, including buttons, while leaving taps to Pressable.
    onMoveShouldSetPanResponderCapture:(_,g)=>!live.current.compact&&!inline&&(Math.abs(g.dx)>6||Math.abs(g.dy)>6),
    onMoveShouldSetPanResponder:(_,g)=>!live.current.compact&&!inline&&(Math.abs(g.dx)>6||Math.abs(g.dy)>6),
    onPanResponderGrant:()=>{origin.current={x:live.current.x,y:live.current.y,edge:null}},
    onPanResponderMove:(_,g)=>{
      const frame=live.current;
      setPosition({x:clamp(origin.current.x+g.dx,0,frame.width-frame.expandedWidth),
        y:clamp(origin.current.y+g.dy,70,frame.height-HEIGHT-35),edge:null});
    },
    onPanResponderRelease:(_,g)=>{
      const frame=live.current;
      const nextX=clamp(origin.current.x+g.dx,0,frame.width-frame.expandedWidth);
      const leftDistance=nextX,rightDistance=frame.width-frame.expandedWidth-nextX;
      // On narrow screens both snap zones can overlap: choose the nearest edge.
      const edge=leftDistance<=22||rightDistance<=22
        ?leftDistance===rightDistance?(g.dx>0?'right':'left'):leftDistance<rightDistance?'left':'right'
        :null;
      const next:Position={x:nextX,y:clamp(origin.current.y+g.dy,70,frame.height-HEIGHT-35),edge};
      setPosition(next);saveDraft('rest-timer-position',next);
      if(edge)setExpanded(false);
    },
    onPanResponderTerminationRequest:()=>false,
    onShouldBlockNativeResponder:()=>true,
    onPanResponderTerminate:()=>setPosition(origin.current)
  });
  if(!inline&&(deadline===null||deadline<=now))return null;
  const remaining=deadline===null?0:Math.max(0,Math.ceil((deadline-Math.max(now,Date.now()))/1000));
  const fmt=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;
  const expand=()=>{
    setPosition({...position,x:edge==='right'?width-expandedWidth-12:12,y});
    setExpanded(true);
  };
  return <View {...(inline?{}:gestures.current.panHandlers)} style={{
    ...(inline?{alignSelf:'flex-start' as const,width:expandedWidth}:{position:'absolute' as const,left:x,top:y,width:timerWidth,zIndex:50,elevation:12}),
    height:HEIGHT,backgroundColor:p.card,borderColor:p.accent,borderWidth:1,borderRadius:12,
    paddingHorizontal:compact?5:8,flexDirection:'row',alignItems:'center',gap:4}}>
    <Pressable accessibilityRole={!inline?'button':undefined} accessibilityLabel={compact?'Déplier le minuteur':inline?'Temps de repos':'Replier le minuteur'}
      onPress={inline?undefined:compact?expand:()=>setExpanded(false)} style={{flex:1,height:38,justifyContent:'center',alignItems:'center',minWidth:0}}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}
        style={{color:p.accent,fontSize:22,fontWeight:'900',fontVariant:['tabular-nums']}}>{fmt}</Text>
    </Pressable>
    {!compact?([['+1 min',60],['+30 s',30],['Reset',null]] as const).map(([label,seconds])=><Pressable
      key={label} accessibilityRole="button" accessibilityLabel={label} disabled={busy}
      onPress={()=>void change(seconds)} style={({pressed})=>({height:34,justifyContent:'center',paddingHorizontal:7,
        borderRadius:8,backgroundColor:pressed?p.line:p.raised,opacity:busy?0.5:1})}>
      <Text numberOfLines={1} style={{color:p.text,fontSize:12,fontWeight:'800'}}>{label}</Text>
    </Pressable>):null}
  </View>;
}
