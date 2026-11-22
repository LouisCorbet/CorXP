import { type ActivityEntry, type EntryExercise, newId } from './activity';

export type EntryTemplate = {id:string;name:string;items:EntryExercise[]};
export const ENTRY_DRAFT_KEY='musculation-draft';
export const ENTRY_TEMPLATE_SOURCE_KEY='musculation-draft-template';
export const TEMPLATE_EDITOR_KEY='musculation-template-editor';

/** Copies values, never the identities of saved exercises or sets. */
export function copyExercises(items:readonly EntryExercise[]):EntryExercise[]{
  return items.map(item=>({...item,id:newId(),sets:item.sets.map(set=>({...set,id:newId()}))}));
}
export function lastExerciseSets(entries:readonly ActivityEntry[],exerciseId:string){
  const latest=[...entries].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.id.localeCompare(a.id))
    .find(entry=>entry.items.some(item=>item.exerciseId===exerciseId&&item.sets.length));
  if(!latest)return undefined;
  return [...entries].filter(entry=>entry.localDay===latest.localDay)
    .sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id))
    .flatMap(entry=>entry.items.filter(item=>item.exerciseId===exerciseId).flatMap(item=>item.sets))
    .map(set=>({...set,id:newId()}));
}
/** Only the selected exercise changes; the entry date, weight and siblings stay intact. */
export function replaceExercise(entry:ActivityEntry,itemId:string,items:EntryExercise[]):ActivityEntry{
  return {...entry,items:entry.items.flatMap(item=>item.id===itemId?items:[item])};
}
