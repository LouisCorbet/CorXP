import { ChallengeLibrary } from './ChallengeLibrary';
import type { ChallengeContext } from '../domain/challengeGoals';
import React, { useEffect, useState } from 'react';
import { Modal, PanResponder, Pressable, ScrollView, Text, View } from 'react-native';
import type { ActivityEntry } from '../domain/activity';
import { CADENCES, challengeMultiplier, challengeProgress, getChallenge, type ChallengeState, type ChallengeWindow } from '../domain/challenges';
import { ChallengeArt, challengeColors } from './ChallengeArt';
import { Action, type UiPalette } from './ExercisePicker';

const labels = {daily:'Défi 24 h',weekly:'Défi hebdo'};
export const formatMultiplier = (value: number) =>
  '×'+value.toLocaleString('fr-FR',{maximumFractionDigits:4});
const dateLabel = (time: number) => new Date(time).toLocaleString('fr-FR',{
  weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',
});
const period = (window: ChallengeWindow) => `${dateLabel(window.startsAt)} → ${dateLabel(window.endsAt)}`;

function remaining(endsAt: number, now: number): string {
  const minutes = Math.max(0,Math.ceil((endsAt-now)/60_000));
  if (!minutes) return 'Expiré';
  const hours = Math.floor(minutes/60);
  const days = Math.floor(hours/24);
  return [days?`${days} j`:'',hours%24?`${hours%24} h`:'',`${minutes%60} min`].filter(Boolean).join(' ');
}

export function ChallengePanel({p,state,entries,weightKg,dark,context,onConfirm}: {
  p: UiPalette; state: ChallengeState; entries: readonly ActivityEntry[]; weightKg: number; dark:boolean;context:ChallengeContext;
  onConfirm: (window: ChallengeWindow)=>void;
}) {
  const [open,setOpen] = useState(false);
  const [tab,setTab]=useState<'active'|'history'|'catalog'>('active');
  const showHistory=tab==='history';
  const swipe=React.useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture:(_,gesture)=>gesture.dx>14&&gesture.dx>1.5*Math.abs(gesture.dy),
    onPanResponderRelease:(_,gesture)=>{if(gesture.dx>60)setOpen(false);},
  })).current;
  const [now,setNow] = useState(Date.now);
  const close = ()=>setOpen(false);
  useEffect(()=>{
    if (!open) return;
    const timer = setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[open]);

  const colors={daily:challengeColors('daily',dark),weekly:challengeColors('weekly',dark)};
  const bonuses = state.bonuses.filter(bonus=>bonus.startsAt<=now&&now<bonus.endsAt);
  const multiplier = challengeMultiplier(now,bonuses);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Ouvrir les défis de musculation"
      onPress={()=>{setNow(Date.now());setTab('active');setOpen(true);}} style={{
        position:'absolute',right:0,top:'36%',paddingHorizontal:6,paddingVertical:10,borderTopLeftRadius:11,
        borderBottomLeftRadius:11,backgroundColor:p.raised,borderWidth:1,borderColor:p.line,alignItems:'center',
      }}>
      <View style={{flexDirection:'row',gap:4,marginBottom:4}}>
        {CADENCES.map(cadence=><View key={cadence} style={{width:7,height:7,borderRadius:4,backgroundColor:colors[cadence].line}}/>)}
      </View>
      <Text style={{color:p.text,fontSize:11,fontWeight:'800'}}>Défis</Text>
    </Pressable>
    <Modal transparent visible={open} animationType="fade" onRequestClose={close}>
      <View style={{flex:1,flexDirection:'row',justifyContent:'flex-end',backgroundColor:'#0008'}}>
        <Pressable accessibilityLabel="Fermer le panneau" onPress={close} style={{flex:1}}/>
        <View {...swipe.panHandlers} accessibilityViewIsModal style={{width:'88%',maxWidth:440,backgroundColor:p.bg,padding:16}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
            <Text style={{color:p.text,fontSize:24,fontWeight:'900'}}>Défis Musculation</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer les défis" hitSlop={10} onPress={close}>
              <Text style={{color:p.text,fontSize:24}}>×</Text>
            </Pressable>
          </View>
          <View style={{flexDirection:'row',flexWrap:'wrap'}}>
            <Action p={p} small accent={tab==='active'} label="En cours" onPress={()=>setTab('active')}/>
            <Action p={p} small accent={tab==='history'} label="Historique" onPress={()=>setTab('history')}/>
            <Action p={p} small accent={tab==='catalog'} label="Catalogue" onPress={()=>setTab('catalog')}/>
          </View>
          <ScrollView key={tab} contentContainerStyle={{paddingTop:8}}>
            {tab==='catalog'?<ChallengeLibrary p={p} context={context} weightKg={weightKg}/> :
             showHistory ? (state.bonuses.length===0?<Text style={{color:p.muted}}>Aucun défi réussi pour le moment.</Text>:
              [...state.bonuses].sort((a,b)=>(b.completedAt??b.startsAt)-(a.completedAt??a.startsAt)).map(bonus=><View
                key={`${bonus.cadence}-${bonus.startsAt}`} style={{
                  backgroundColor:p.card,borderLeftWidth:4,borderColor:colors[bonus.cadence].line,borderRadius:8,padding:10,marginBottom:8,
                }}>
                <View style={{flexDirection:'row',alignItems:'center',gap:9,marginBottom:5}}>
                  <ChallengeArt cadence={bonus.cadence} challengeId={bonus.challengeId} size={40} dark={dark}/>
                  <View style={{flex:1}}>
                    <Text style={{color:p.text,fontWeight:'900'}}>{getChallenge(bonus)?.name??bonus.challengeId}</Text>
                    <Text style={{color:colors[bonus.cadence].ink}}>{labels[bonus.cadence]} · {formatMultiplier(bonus.multiplier)}</Text>
                  </View>
                </View>
                {bonus.completedAt!==undefined?<Text style={{color:p.muted}}>Réussi le {dateLabel(bonus.completedAt)}</Text>:null}
                <Text style={{color:p.muted}}>Fenêtre du bonus · {period(bonus)}</Text>
              </View>)) : <>
            {CADENCES.map(cadence=>{
              const window = state.active[cadence];
              const challenge = window && getChallenge(window);
              if (!window || !challenge) return null;
              const checks = challengeProgress(window,entries,weightKg,now,context);
              const manual = checks.some(check=>check.attestation);
              const canConfirm = now>=window.startsAt&&now<window.endsAt
                && checks.every(check=>check.attestation||check.current>=check.target);
              return <View key={cadence} style={{
                backgroundColor:p.card,borderWidth:1,borderColor:colors[cadence].line,borderRadius:14,padding:12,marginBottom:12,
              }}>
                <View style={{flexDirection:'row',gap:10,alignItems:'center'}}>
                  <ChallengeArt cadence={cadence} challengeId={window.challengeId} dark={dark}/>
                  <View style={{flex:1}}>
                    <Text style={{color:colors[cadence].ink,backgroundColor:colors[cadence].fill,alignSelf:'flex-start',padding:5,borderRadius:5,fontWeight:'800'}}>
                      {labels[cadence]} · {formatMultiplier(challenge.multiplier)}
                    </Text>
                    <Text style={{color:p.text,fontSize:18,fontWeight:'900',marginTop:4}}>{challenge.name}</Text>
                  </View>
                </View>
                <Text style={{color:p.muted,marginVertical:4}}>{period(window)}{'\n'}{remaining(window.endsAt,now)}</Text>
                {checks.map((check,index)=><Text key={index} style={{color:p.text,marginVertical:3}}>
                  {check.label}{check.attestation?'':` · ${Math.min(check.current,check.target)}/${check.target}`}
                </Text>)}
                {manual?<Pressable accessibilityRole="button" disabled={!canConfirm}
                  onPress={()=>{setNow(Date.now());onConfirm(window);}}
                  style={{backgroundColor:colors[cadence].fill,opacity:canConfirm?1:0.5,padding:10,borderRadius:8,marginTop:8,alignItems:'center'}}>
                  <Text style={{color:colors[cadence].ink,fontWeight:'800'}}>J’ai terminé ce défi</Text>
                </Pressable>:null}
              </View>;
            })}
            <Text style={{color:p.text,fontSize:18,fontWeight:'900',marginBottom:5}}>
              Bonus actifs{bonuses.length?` · ${formatMultiplier(multiplier)}`:''}
            </Text>
            {bonuses.length===0?<Text style={{color:p.muted}}>Aucun bonus actif.</Text>:bonuses.map(bonus=><View
              key={`${bonus.cadence}-${bonus.startsAt}`} style={{borderLeftWidth:4,borderColor:colors[bonus.cadence].line,paddingLeft:8,marginVertical:5}}>
              <Text style={{color:p.text,fontWeight:'800'}}>
                {labels[bonus.cadence]} · {getChallenge(bonus)?.name} · {formatMultiplier(bonus.multiplier)}
              </Text>
              <Text style={{color:p.muted}}>{period(bonus)}</Text>
            </View>)}
            </>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </>;
}
