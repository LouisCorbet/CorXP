import { initializeDatabase } from './database';
export function loadDraft<T>(key:string):T|null{
  const raw=initializeDatabase().getFirstSync<{value:string}>('SELECT value FROM app_meta WHERE key=?',[key]);
  try{return raw?JSON.parse(raw.value) as T:null}catch{return null}
}
export function saveDraft(key:string,value:unknown):void{
  initializeDatabase().runSync('INSERT OR REPLACE INTO app_meta(key,value) VALUES (?,?)',[key,JSON.stringify(value)]);
}
export function clearDraft(key:string):void{
  initializeDatabase().runSync('DELETE FROM app_meta WHERE key=?',[key]);
}
