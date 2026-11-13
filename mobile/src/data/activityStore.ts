import { initializeDatabase } from './database';
import type { ActivityEntry, StoredProfile } from '../domain/activity';

const defaults: StoredProfile={name:'',weightKg:70,avatar:'◆',theme:'dark',favorites:[]};
export function ensureActivitySchema():void {
  const db=initializeDatabase();
  db.execSync(`
    CREATE TABLE IF NOT EXISTS profile_settings(key TEXT PRIMARY KEY NOT NULL,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS activity_entries(
      id TEXT PRIMARY KEY NOT NULL,
      local_day TEXT NOT NULL,
      created_at TEXT NOT NULL,
      payload TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS activity_entries_day_idx ON activity_entries(local_day,created_at);
  `);
}
export function loadProfile():StoredProfile {
  ensureActivitySchema();
  const settings=initializeDatabase().getAllSync<{key:string;value:string}>('SELECT key,value FROM profile_settings');
  const get=(key:string)=>settings.find(s=>s.key===key)?.value;
  let favorites:string[]=[];
  try {
    const parsed=JSON.parse(get('favorites')??'[]');
    if(Array.isArray(parsed))favorites=parsed.filter((v):v is string=>typeof v==='string');
  }catch{favorites=[];}
  const weight=Number(get('weight')??defaults.weightKg);
  return {
    name:get('name')??defaults.name,
    weightKg:Number.isFinite(weight)&&weight>0?weight:defaults.weightKg,
    avatar:get('avatar')??defaults.avatar,
    theme:get('theme')==='earth'?'earth':'dark',
    favorites
  };
}
export function saveProfile(profile:StoredProfile):void {
  ensureActivitySchema();
  if(!Number.isFinite(profile.weightKg)||profile.weightKg<=0)throw new RangeError('Poids invalide');
  const db=initializeDatabase();
  db.withTransactionSync(()=>{
    for(const [key,value] of Object.entries({
      name:profile.name,weight:String(profile.weightKg),avatar:profile.avatar,
      theme:profile.theme,favorites:JSON.stringify(profile.favorites)
    }))db.runSync('INSERT OR REPLACE INTO profile_settings(key,value) VALUES (?,?)',[key,value]);
  });
}
export function listEntries():ActivityEntry[] {
  ensureActivitySchema();
  const rows=initializeDatabase().getAllSync<{payload:string}>('SELECT payload FROM activity_entries ORDER BY created_at ASC,id ASC');
  return rows.map(row=>JSON.parse(row.payload) as ActivityEntry);
}
export function storeEntry(entry:ActivityEntry):void {
  ensureActivitySchema();
  if(!entry.items.length||entry.items.every(item=>!item.sets.length)) throw new RangeError('Saisie vide');
  const db=initializeDatabase();
  db.withTransactionSync(()=>{
    db.runSync('INSERT INTO activity_entries(id,local_day,created_at,payload) VALUES (?,?,?,?)',
      [entry.id,entry.localDay,entry.createdAt,JSON.stringify(entry)]);
  });
}
export function deleteEntry(id:string):void {
  ensureActivitySchema();
  initializeDatabase().runSync('DELETE FROM activity_entries WHERE id=?',[id]);
}
