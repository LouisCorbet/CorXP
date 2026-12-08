import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSource,newerVersion,parseRelease,DEFAULT_UPDATE_SOURCE} from '../src/domain/appUpdates.ts';
test('source par défaut et URL personnalisée',()=>{assert.equal(normalizeSource('https://github.com/LouisCorbet/CorXP/'),DEFAULT_UPDATE_SOURCE);assert.throws(()=>normalizeSource('https://evil.example/x'));});
test('versions numériques strictes',()=>{assert.ok(newerVersion('v0.10.0','0.9.9'));assert.ok(!newerVersion('0.9.0','0.9.0'));assert.ok(!newerVersion('0.9.0-beta','0.8.0'));});
test('release stable et APK du dépôt choisi',()=>{const r={tag_name:'v0.7.0',body:'Nouveautés',assets:[{name:'CorXP-0.7.0.apk',browser_download_url:'https://github.com/LouisCorbet/CorXP/releases/download/v0.7.0/CorXP-0.7.0.apk'}]};assert.equal(parseRelease(r,DEFAULT_UPDATE_SOURCE,'0.6.0').version,'0.7.0');assert.equal(parseRelease({...r,prerelease:true},DEFAULT_UPDATE_SOURCE,'0.6.0'),null);assert.throws(()=>parseRelease(r,'other/repo','0.6.0'));});
