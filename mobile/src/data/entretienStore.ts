import { initializeDatabase } from './database';
import type { EntretienEntry } from '../domain/entretien';
export function ensureEntretienSchema():void{
 initializeDatabase().execSync(`
 CREATE TABLE IF NOT EXISTS entretien_entries(id TEXT PRIMARY KEY NOT NULL,local_day TEXT NOT NULL,created_at TEXT NOT NULL,payload TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS entretien_day_idx ON entretien_entries(local_day,created_at);
 CREATE TABLE IF NOT EXISTS entretien_favorites(task_id TEXT PRIMARY KEY NOT NULL);
 `);
}
export function listEntretienEntries():EntretienEntry[]{
 ensureEntretienSchema();
 return initializeDatabase().getAllSync<{payload:string}>('SELECT payload FROM entretien_entries ORDER BY created_at,id')
 .map(row=>JSON.parse(row.payload) as EntretienEntry);
}
export function saveEntretienEntry(entry:EntretienEntry):void{
 ensureEntretienSchema();
 initializeDatabase().runSync('INSERT INTO entretien_entries(id,local_day,created_at,payload) VALUES(?,?,?,?)',[entry.id,entry.localDay,entry.createdAt,JSON.stringify(entry)]);
}
export function deleteEntretienEntry(id:string):void{
 ensureEntretienSchema();initializeDatabase().runSync('DELETE FROM entretien_entries WHERE id=?',[id]);
}
export function listEntretienFavorites():string[]{
 ensureEntretienSchema();return initializeDatabase().getAllSync<{task_id:string}>('SELECT task_id FROM entretien_favorites ORDER BY rowid').map(r=>r.task_id);
}
export function toggleEntretienFavorite(id:string):void{
 ensureEntretienSchema();
 const db=initializeDatabase();
 if(db.getFirstSync('SELECT task_id FROM entretien_favorites WHERE task_id=?',[id]))
  db.runSync('DELETE FROM entretien_favorites WHERE task_id=?',[id]);
 else db.runSync('INSERT INTO entretien_favorites(task_id) VALUES(?)',[id]);
}

export function updateEntretienEntry(entry:EntretienEntry):void{
 ensureEntretienSchema();
 const db=initializeDatabase();
 if(!db.getFirstSync('SELECT id FROM entretien_entries WHERE id=?',[entry.id]))throw new Error('Activité introuvable');
 db.runSync('UPDATE entretien_entries SET local_day=?,created_at=?,payload=? WHERE id=?',[entry.localDay,entry.createdAt,JSON.stringify(entry),entry.id]);
}
