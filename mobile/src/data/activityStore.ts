import { resolveColorMode } from '../domain/themes';
import { copyExercises, ENTRY_DRAFT_KEY, ENTRY_TEMPLATE_SOURCE_KEY, type EntryTemplate } from '../domain/entryDraft';
import { clearDraft, loadDraft, saveDraft } from './draftStore';
import { EMPTY_CHALLENGES, type ChallengeState } from '../domain/challenges';
import { initializeDatabase } from './database';
import type { ActivityEntry, StoredProfile } from '../domain/activity';

const defaults: StoredProfile={name:'',weightKg:70,avatar:'◆',theme:'dark',colorMode:'dark',favorites:[]};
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
    CREATE TABLE IF NOT EXISTS activity_templates(
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      items TEXT NOT NULL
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
  const theme=(['dark','earth','ocean','forest','ember','neon'].includes(get('theme')??'')
    ? get('theme') as StoredProfile['theme'] : defaults.theme);
  return {
    name:get('name')??defaults.name,
    weightKg:Number.isFinite(weight)&&weight>0?weight:defaults.weightKg,
    avatar:get('avatar')??defaults.avatar,
    theme,
    colorMode:resolveColorMode(get('colorMode'),theme),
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
      theme:profile.theme,colorMode:profile.colorMode,favorites:JSON.stringify(profile.favorites)
    }))db.runSync('INSERT OR REPLACE INTO profile_settings(key,value) VALUES (?,?)',[key,value]);
  });
}
export function listEntries():ActivityEntry[] {
  ensureActivitySchema();
  const rows=initializeDatabase().getAllSync<{payload:string}>('SELECT payload FROM activity_entries ORDER BY created_at ASC,id ASC');
  return rows.map(row=>JSON.parse(row.payload) as ActivityEntry);
}
export function storeEntry(entry:ActivityEntry,challenges?:ChallengeState,finishDraft=false):void {
  ensureActivitySchema();
  if(!entry.items.length||entry.items.every(item=>!item.sets.length)) throw new RangeError('Saisie vide');
  const db=initializeDatabase();
  db.withTransactionSync(()=>{
    db.runSync('INSERT INTO activity_entries(id,local_day,created_at,payload) VALUES (?,?,?,?)',
      [entry.id,entry.localDay,entry.createdAt,JSON.stringify(entry)]);
    if(challenges)saveChallenges(challenges);
    if(finishDraft){
      const source=loadDraft<string>(ENTRY_TEMPLATE_SOURCE_KEY);
      if(source)db.runSync('UPDATE activity_templates SET items=? WHERE id=?',[JSON.stringify(copyExercises(entry.items)),source]);
      clearDraft(ENTRY_DRAFT_KEY);
      clearDraft(ENTRY_TEMPLATE_SOURCE_KEY);
    }
  });
}
/** Remplace uniquement la saisie concernée, en conservant son id et sa date d'origine. */
export function updateEntry(entry:ActivityEntry,challenges?:ChallengeState):void {
  ensureActivitySchema();
  if(!entry.items.length||entry.items.every(item=>!item.sets.length))throw new RangeError('Saisie vide');
  const db=initializeDatabase();
  const exists=db.getFirstSync<{id:string}>('SELECT id FROM activity_entries WHERE id=?',[entry.id]);
  if(!exists)throw new Error('Saisie introuvable');
  db.withTransactionSync(()=>{
    db.runSync('UPDATE activity_entries SET local_day=?,created_at=?,payload=? WHERE id=?',
      [entry.localDay,entry.createdAt,JSON.stringify(entry),entry.id]);
    if(challenges)saveChallenges(challenges);
  });
}
export function deleteEntry(id:string):void {
  ensureActivitySchema();
  initializeDatabase().runSync('DELETE FROM activity_entries WHERE id=?',[id]);
}

export type ReminderSettings={enabled:boolean;hour:number;minute:number;weekdays:number[]};
export const DEFAULT_REMINDER:ReminderSettings={enabled:false,hour:19,minute:0,weekdays:[2,3,4,5,6]};
export function loadReminder():ReminderSettings {
  ensureActivitySchema();
  const raw=initializeDatabase().getFirstSync<{value:string}>('SELECT value FROM profile_settings WHERE key=?',['reminder'])?.value;
  if(!raw)return {...DEFAULT_REMINDER,weekdays:[...DEFAULT_REMINDER.weekdays]};
  try {
    const value=JSON.parse(raw) as Partial<ReminderSettings>;
    return {
      enabled:value.enabled===true,
      hour:typeof value.hour==='number'&&Number.isInteger(value.hour)&&value.hour>=0&&value.hour<=23?value.hour:DEFAULT_REMINDER.hour,
      minute:typeof value.minute==='number'&&Number.isInteger(value.minute)&&value.minute>=0&&value.minute<=59?value.minute:DEFAULT_REMINDER.minute,
      weekdays:Array.isArray(value.weekdays)?[...new Set(value.weekdays.filter((d):d is number=>Number.isInteger(d)&&d>=1&&d<=7))]:[...DEFAULT_REMINDER.weekdays]
    };
  }catch{return {...DEFAULT_REMINDER,weekdays:[...DEFAULT_REMINDER.weekdays]};}
}
export function saveReminder(settings:ReminderSettings):void {
  ensureActivitySchema();
  initializeDatabase().runSync('INSERT OR REPLACE INTO profile_settings(key,value) VALUES (?,?)',['reminder',JSON.stringify(settings)]);
}

export function loadChallenges():ChallengeState {
  const raw=initializeDatabase().getFirstSync<{value:string}>(
    'SELECT value FROM profile_settings WHERE key=?',['musculation-challenges']
  )?.value;
  return raw?JSON.parse(raw) as ChallengeState:EMPTY_CHALLENGES;
}

export function saveChallenges(challenges:ChallengeState):void {
  initializeDatabase().runSync(
    'INSERT OR REPLACE INTO profile_settings(key,value) VALUES (?,?)',
    ['musculation-challenges',JSON.stringify(challenges)]
  );
}

export function listEntryTemplates():EntryTemplate[] {
  return initializeDatabase().getAllSync<{id:string;name:string;items:string}>(
    'SELECT id,name,items FROM activity_templates ORDER BY name COLLATE NOCASE,id'
  ).map(row=>({...row,items:JSON.parse(row.items) as EntryTemplate['items']}));
}

export function saveEntryTemplate(template:EntryTemplate):void {
  initializeDatabase().runSync(
    'INSERT INTO activity_templates(id,name,items) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,items=excluded.items',
    [template.id,template.name,JSON.stringify(copyExercises(template.items))]
  );
}

export function prepareEntryDraft(items:EntryTemplate['items'],source?:string):void {
  initializeDatabase().withTransactionSync(()=>{
    saveDraft(ENTRY_DRAFT_KEY,copyExercises(items));
    if(source)saveDraft(ENTRY_TEMPLATE_SOURCE_KEY,source);
    else clearDraft(ENTRY_TEMPLATE_SOURCE_KEY);
  });
}
