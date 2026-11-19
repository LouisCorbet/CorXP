import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
function config(overrides={}){
  const env={...process.env,...overrides};
  if(!Object.hasOwn(overrides,'CORXP_VERSION'))delete env.CORXP_VERSION;
  if(!Object.hasOwn(overrides,'CORXP_VERSION_CODE'))delete env.CORXP_VERSION_CODE;
  return JSON.parse(execFileSync(process.execPath,['-e',"const c=require('./app.config.js').expo;process.stdout.write(JSON.stringify({version:c.version,code:c.android.versionCode}))"],{
    cwd:new URL('..',import.meta.url),env,encoding:'utf8'
  }));
}
test('Expo reprend la version de livraison et un code interne distinct du suffixe visible',()=>{
  const c=config();assert.equal(c.version,pkg.version);assert.equal(c.code,pkg.corxp.androidVersionCode);
  assert.ok(c.code>229);
});
test('la compilation peut injecter un code Android supérieur pour une mise à jour',()=>{
  const c=config({CORXP_VERSION:'9.8.7',CORXP_VERSION_CODE:'999'});
  assert.equal(c.version,'9.8.7');assert.equal(c.code,999);
});
