import { CHALLENGES } from '../domain/challengeSelection';
import React from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import type { Cadence } from '../domain/challengeCatalog';

export function challengeColors(cadence:Cadence,dark:boolean){
  if(cadence==='daily'){
    return dark?{fill:'#293B33',ink:'#C4DDCC',line:'#597768'}:{fill:'#E4EFE5',ink:'#315544',line:'#A8BFAE'};
  }
  return dark?{fill:'#42312F',ink:'#F1C8BE',line:'#8E625A'}:{fill:'#F6E7E2',ink:'#763F39',line:'#D5AAA1'};
}

const icons:ImageSourcePropType[]=[
  require('./challenge-art/00.png'),require('./challenge-art/01.png'),require('./challenge-art/02.png'),require('./challenge-art/03.png'),
  require('./challenge-art/04.png'),require('./challenge-art/05.png'),require('./challenge-art/06.png'),require('./challenge-art/07.png'),
  require('./challenge-art/08.png'),require('./challenge-art/09.png'),require('./challenge-art/10.png'),require('./challenge-art/11.png'),
  require('./challenge-art/12.png'),require('./challenge-art/13.png'),require('./challenge-art/14.png'),require('./challenge-art/15.png'),
];

const motifs:Record<Cadence,Record<string,number>> = {
  daily:{
    'first':0,'water':1,'sleep':2,'duo':15,'short-cardio':3,
    'short-plank':4,'pushups':5,'chinups':6,'trio':13,'return':12,
    'cardio':3,'plank':4,'lunges':7,'bench':8,'fly':0,
    'shrug':15,'press':0,'fifty':13,'small-mix':3,'small-core':4,
    'protein':9,'long-cardio':3,'thirty-pushups':5,'three-three':13,'press-mix':8,
    'romanian-mix':7,'chest-mix':8,'fifteen-chinups':6,'shoulders':0,'cardio-core':4,
    'two-three':13,'water-cardio':1,'split':7,'double-return':12,'push-pull-legs':6,
    'hundred':13,'six':10,'two-five':15,'sandwich':3,'strength-core':4,
    'shoulders-plus':15,'floor':5,'legs':7,'twelve':15,'all':14,
    'buffet':13,'three-four':10,'cardio-plus':3,'pushup-plus':5,'achievement':10,
    'achievement-duo':10,'recovery':2,
  },
  weekly:{
    'two-days':11,'four':13,'short-cardio':3,'short-plank':4,'pushups':5,
    'bench':8,'legs-days':7,'short-mix':4,'three-days':11,'eight':15,
    'hundred':13,'cardio':3,'plank':4,'fifty-pushups':5,'chinups':6,
    'return':12,'bench-repeat':8,'shoulders':0,'lunges':7,'discovery':14,
    'thirty':15,'same':13,'three-six':15,'ten':0,'hour':12,
    'eight-plank':4,'press-mix':8,'chest':8,'romanian':7,'floor':5,
    'two-hundred':13,'cardio-four-days':11,'repeat-menu':3,'four-days':11,'forty':15,
    'casting':13,'pillars':14,'two-ten':0,'legs':7,'bar':6,
    'shoulders-repeat':0,'core-cardio':4,'three-hundred':13,'forty-five':15,'cardio-boss':3,
    'twelve':15,'hundred-pushups':5,'all-repeat':14,'four-times':11,'achievement':10,
    'achievement-duo':10,'all':12,
  },
};

export function ChallengeArt({cadence,challengeId,size=54,dark}:{
  cadence:Cadence;challengeId:string;size?:number;dark:boolean;
}){
  const colors=challengeColors(cadence,dark);
  const illustrations=motifs[cadence];
  const rule=CHALLENGES[cadence].find(item=>item.id===challengeId)?.rules[0];
  const defaultMotif=rule?.type==='attest'?({sleep:2,water:1,'water-breaks':1,protein:9,'lean-protein':9,calories:9}[rule.key])
    :rule?.type==='achievement'?10:rule?.type==='attendance'||rule?.type==='template'||rule?.type==='measure'?11
    :rule?.type==='block'||rule?.type==='total'&&rule.metric.includes('cardio')?3
    :rule?.type==='total'&&rule.metric==='gainage'?4:rule?.type==='total'&&rule.metric==='timed'?12:0;
  const motif=illustrations[challengeId]??defaultMotif;
  const catalogIndex=CHALLENGES[cadence].findIndex(item=>item.id===challengeId);
  const variant=Object.keys(illustrations).filter(id=>illustrations[id]===motif).indexOf(challengeId);
  const secondary=icons[(motif+(catalogIndex>=0?catalogIndex:variant)+1)%icons.length];
  const badge=icons[(motif+Math.floor(catalogIndex/icons.length)+8)%icons.length];
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={{
    width:size,height:size,borderRadius:size*0.26,backgroundColor:colors.fill,borderWidth:1,borderColor:colors.line,
    alignItems:'center',justifyContent:'center',
  }}>
    <Image source={icons[motif]} resizeMode="contain" fadeDuration={0}
      style={{width:size*0.82,height:size*0.82}}/>
    {catalogIndex>=0||variant>0?<Image source={secondary} resizeMode="contain" fadeDuration={0}
      style={{position:'absolute',right:1,bottom:1,width:size*0.32,height:size*0.32,borderRadius:size*0.12,
        backgroundColor:colors.fill,borderWidth:1,borderColor:colors.line}}/>:null}
    {catalogIndex>=0?<Image source={badge} resizeMode="contain" fadeDuration={0}
      style={{position:'absolute',left:1,top:1,width:size*0.26,height:size*0.26,borderRadius:size*0.1,
        backgroundColor:colors.fill,borderWidth:1,borderColor:colors.line}}/>:null}
  </View>;
}
