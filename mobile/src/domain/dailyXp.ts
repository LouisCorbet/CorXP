import {localCalendarDay, type DaySession} from './activity';

// Newest first for the inverted history list. Step by local dates across DST.
export function dailyXp(sessions: Pick<DaySession,'day'|'xp'>[], today:Date, full=false){
  const xp=new Map(sessions.map(s=>[s.day,s.xp]));
  const first=sessions.reduce((min,s)=>s.day<min?s.day:min,'9999-12-31');
  const cursor=new Date(today);
  cursor.setHours(12,0,0,0);
  const days:{day:string;xp:number}[]=[];
  while(full || days.length<7){
    const day=localCalendarDay(cursor);
    if(full && day<first)break;
    days.push({day,xp:xp.get(day)??0});
    cursor.setDate(cursor.getDate()-1);
  }
  return days;
}
