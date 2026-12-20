import React,{useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Easing,Modal,Pressable,ScrollView,Text,View} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,RadialGradient,Stop,Path,G} from 'react-native-svg';
import type {UiPalette} from './ExercisePicker';
export type CelebrationItem={key:string;title:string;details:string[];kind?:'session'|'challenge'|'achievement'|'level'};
const palette={session:{gold:'#64E6FF',light:'#DCFAFF',label:'BILAN DE SÉANCE'},challenge:{gold:'#FFD26A',light:'#FFF2B0',label:'DÉFI ACCOMPLI'},achievement:{gold:'#70E5B6',light:'#D0FFEF',label:'SUCCÈS DÉBLOQUÉ'},level:{gold:'#BCA3FF',light:'#F2E5FF',label:'NIVEAU SUPÉRIEUR'}};
const particles=Array.from({length:24},(_,i)=>({angle:i*Math.PI*2/24,radius:76+(i%4)*19,size:3+i%4}));
export function Celebration({item,p,onClose}:{item:CelebrationItem;p:UiPalette;onClose:()=>void}){
  const kind=item.kind??(item.key.includes('achievement')?'achievement':'level'),colors=palette[kind];
  const appear=useRef(new Animated.Value(0)).current,burst=useRef(new Animated.Value(0)).current,orbit=useRef(new Animated.Value(0)).current;
  const [reduced,setReduced]=useState(true);
  useEffect(()=>{
    let active=true;
    AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(active)setReduced(v);}).catch(()=>{});
    const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);
    return ()=>{active=false;sub.remove();};
  },[]);
  useEffect(()=>{
    appear.setValue(reduced?1:0);burst.setValue(reduced?1:0);orbit.setValue(0);
    if(reduced)return;
    const entry=Animated.parallel([Animated.spring(appear,{toValue:1,friction:6,tension:55,useNativeDriver:true}),Animated.timing(burst,{toValue:1,duration:950,easing:Easing.out(Easing.cubic),useNativeDriver:true})]);
    const rotation=Animated.loop(Animated.timing(orbit,{toValue:1,duration:18000,easing:Easing.linear,useNativeDriver:true}));
    entry.start();rotation.start();
    return ()=>{entry.stop();rotation.stop();};
  },[appear,burst,orbit,reduced]);
  const scale=appear.interpolate({inputRange:[0,1],outputRange:[.78,1]});
  const rotation=orbit.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
  return <Modal visible transparent animationType="none" onRequestClose={onClose}>
    <View style={{flex:1,justifyContent:'center',padding:20,backgroundColor:'#080611EE'}}>
      <Animated.View style={{opacity:appear,transform:[{scale}],borderRadius:28,borderWidth:1,borderColor:colors.gold,backgroundColor:p.card,overflow:'hidden',maxHeight:'90%'}}>
        <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0}}>
          <Svg width="100%" height="100%" viewBox="0 0 320 480" preserveAspectRatio="xMidYMin slice">
            <Defs><RadialGradient id="halo" cx="50%" cy="28%" rx="62%" ry="55%"><Stop offset="0" stopColor={colors.gold} stopOpacity=".33"/><Stop offset="1" stopColor={colors.gold} stopOpacity="0"/></RadialGradient></Defs>
            <Path d="M0 0H320V480H0Z" fill="url(#halo)"/>
          </Svg>
        </View>
        <ScrollView contentContainerStyle={{alignItems:'center',padding:22}} bounces={false}>
          <View style={{width:260,height:220,alignItems:'center',justifyContent:'center'}} pointerEvents="none">
            <Animated.View style={{position:'absolute',width:230,height:230,transform:[{rotate:rotation}]}}>
              <Svg width="230" height="230" viewBox="0 0 230 230">
                <Defs><RadialGradient id="rays"><Stop offset="0" stopColor={colors.light} stopOpacity=".7"/><Stop offset="1" stopColor={colors.gold} stopOpacity="0"/></RadialGradient></Defs>
                {Array.from({length:12},(_,i)=><Path key={i} d="M115 115L99 0L131 0Z" fill="url(#rays)" transform={`rotate(${i*30} 115 115)`}/>)}
                <Circle cx="115" cy="115" r="87" stroke={colors.gold} strokeOpacity=".35" strokeWidth="1" fill="none" strokeDasharray="3 9"/>
              </Svg>
            </Animated.View>
            {particles.map((particle,i)=><Animated.View key={i} style={{position:'absolute',left:130-particle.size/2,top:110-particle.size/2,width:particle.size,height:particle.size,borderRadius:particle.size,backgroundColor:i%3===0?colors.light:colors.gold,opacity:burst.interpolate({inputRange:[0,.3,1],outputRange:[0,1,.65]}),transform:[{translateX:burst.interpolate({inputRange:[0,1],outputRange:[0,Math.cos(particle.angle)*particle.radius]})},{translateY:burst.interpolate({inputRange:[0,1],outputRange:[0,Math.sin(particle.angle)*particle.radius]})}]}}/>)}
            <Svg width="148" height="148" viewBox="0 0 148 148">
              <Defs><LinearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={colors.light}/><Stop offset=".55" stopColor={colors.gold}/><Stop offset="1" stopColor={colors.gold} stopOpacity=".55"/></LinearGradient></Defs>
              <Circle cx="74" cy="74" r="67" fill="#141025" stroke={colors.gold} strokeWidth="2"/>
              <Circle cx="74" cy="74" r="59" stroke={colors.gold} strokeOpacity=".5" strokeWidth="1" fill="none"/>
              {kind==='level'?<G fill="url(#metal)"><Path d="M38 83L74 43L110 83H90V109H58V83Z"/><Path d="M51 40L74 15L97 40L74 31Z"/></G>:kind==='challenge'?<G fill="url(#metal)"><Path d="M74 25L115 41V74C115 99 97 116 74 126C51 116 33 99 33 74V41Z"/><Path d="M51 74L67 90L98 57" fill="none" stroke="#18142A" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"/></G>:<G fill="url(#metal)"><Path d="M49 32H99V67C99 87 88 96 80 99V111H100V121H48V111H68V99C56 95 49 83 49 67Z"/><Path d="M49 41H29V60C29 77 40 86 55 86V76C45 75 39 69 39 60V51H49ZM99 41H119V60C119 77 108 86 93 86V76C103 75 109 69 109 60V51H99Z"/></G>}
            </Svg>
          </View>
          <Text style={{color:colors.gold,fontSize:11,fontWeight:'900',letterSpacing:2.5,textAlign:'center'}}>{colors.label}</Text>
          <Text accessibilityRole="header" style={{color:p.text,fontSize:27,fontWeight:'900',textAlign:'center',marginTop:8}}>{item.title}</Text>
          {item.details.map((d,i)=><Text key={i} style={{color:i===0?colors.gold:p.text,fontSize:i===0?21:15,fontWeight:i===0?'800':'500',marginTop:10,textAlign:'center'}}>{d}</Text>)}
          <Pressable accessibilityRole="button" onPress={onClose} style={({pressed})=>({alignSelf:'stretch',marginTop:24,padding:15,borderRadius:15,backgroundColor:pressed?colors.light:colors.gold})}><Text style={{color:'#141025',fontSize:16,fontWeight:'900',textAlign:'center'}}>Continuer</Text></Pressable>
        </ScrollView>
      </Animated.View>
    </View>
  </Modal>;
}
