import {allocateXp} from './xp';
import type {Skill} from './musculation';

type Skills=Partial<Record<Skill,number>>;
export type Gain={day:string;xp:number;skills?:Skills};
export type Loss={day:string;xp:number};
export type Period={start:string;today:string};
const cents=(x:number)=>Math.round(x*100)/100;
const ordinal=(day:string)=>Date.parse(day+'T00:00:00Z')/86400000;

// Replay in calendar order so an exhausted balance never consumes future gains.
// UTC ordinals represent local calendar labels, independent of DST.
export function replayXp(gains:Gain[],{start,today}:Period){
  const losses:Loss[]=[];
  const skills:Skills={};
  let domainXp=0,lastSession=NaN,cursor=ordinal(start)+1;
  function settle(until:number){
    if(!Number.isFinite(until))return;
    if(Number.isFinite(lastSession))cursor=Math.max(cursor,lastSession+3);
    while(Number.isFinite(lastSession)&&cursor<until&&domainXp>0){
      const xp=Math.min(domainXp,cents(100*Math.log2(cursor-lastSession-1)));
      const balances=Object.entries(skills).filter(([id,v])=>id!=='cardio'&&v>0);
      const total=balances.reduce((sum,[,v])=>sum+Math.round(v*100),0);
      if(total){
        const split=allocateXp(Math.min(xp,total/100),balances.map(([skillId,v])=>({
          skillId,percent:Math.round(v*100)*100/total
        })));
        for(const part of split){
          const id=part.skillId as Skill;
          skills[id]=cents((skills[id]??0)-part.xp);
        }
      }
      domainXp=cents(domainXp-xp);
      losses.push({day:new Date(cursor*86400000).toISOString().slice(0,10),xp});
      cursor++;
    }
    cursor=Math.max(cursor,until);
  }
  for(const gain of [...gains].sort((a,b)=>a.day.localeCompare(b.day))){
    const day=ordinal(gain.day);
    settle(Math.min(day,ordinal(today)));
    domainXp=cents(domainXp+gain.xp);
    // Standalone challenge rewards do not count as workouts.
    if(gain.skills){
      lastSession=Math.max(ordinal(start),day);
      for(const [key,value] of Object.entries(gain.skills)){
        const id=key as Skill;
        skills[id]=cents((skills[id]??0)+value);
      }
    }
  }
  settle(ordinal(today));
  return {domainXp,skills,losses};
}
