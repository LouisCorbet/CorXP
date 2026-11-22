import assert from 'node:assert/strict';
import test from 'node:test';
import { paletteFor, resolveColorMode } from '../src/domain/themes.ts';

const themes=['dark','earth','ocean','forest','ember','neon'];
const baseKeys=['bg','card','raised','text','muted','line'];

test('les thèmes partagent les mêmes surfaces et textes dans chaque mode',()=>{
  for(const mode of ['light','dark']){
    const reference=paletteFor('dark',mode);
    for(const theme of themes){
      const palette=paletteFor(theme,mode);
      for(const key of baseKeys)assert.equal(palette[key],reference[key]);
    }
    assert.equal(new Set(themes.map(theme=>paletteFor(theme,mode).accent)).size,themes.length);
  }
});

test('le mode sur un ancien profil reprend son apparence précédente',()=>{
  assert.equal(resolveColorMode(undefined,'earth'),'light');
  assert.equal(resolveColorMode(undefined,'ocean'),'dark');
  assert.equal(resolveColorMode('light','ocean'),'light');
  assert.equal(resolveColorMode('dark','earth'),'dark');
});
