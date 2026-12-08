export const DEFAULT_UPDATE_SOURCE='LouisCorbet/CorXP';
export type AppRelease={version:string;notes:string;url:string;sha256:string};
export function normalizeSource(value:string):string {
  const source=value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/+$/,'');
  if(!/^[a-zA-Z0-9][a-zA-Z0-9-]*\/[a-zA-Z0-9_.-]+$/.test(source)||source.split('/').some(x=>x==='.'||x==='..'))throw new Error('Indique un dépôt GitHub au format propriétaire/dépôt.');
  return source;
}
function parts(v:string){if(!/^v?\d+\.\d+\.\d+$/.test(v))return null;const p=v.replace(/^v/,'').split('.').map(Number);return p.every(Number.isSafeInteger)?p:null;}
export function newerVersion(candidate:string,current:string):boolean{
  const a=parts(candidate),b=parts(current);if(!a||!b)return false;
  for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;
}
export function parseRelease(raw:unknown,source:string,current:string):AppRelease|null{
  const r=raw as {tag_name?:string;draft?:boolean;prerelease?:boolean;body?:string;assets?:{name:string;browser_download_url:string;digest?:string}[]};
  if(!r||r.draft||r.prerelease||typeof r.tag_name!=='string'||!newerVersion(r.tag_name,current))return null;
  const version=r.tag_name.replace(/^v/,'');
  const assets=Array.isArray(r.assets)?r.assets:[];
  const asset=assets.find(a=>a.name?.toLowerCase()===('CorXP-'+version+'.apk').toLowerCase())??(assets.filter(a=>/\.apk$/i.test(a.name)).length===1?assets.find(a=>/\.apk$/i.test(a.name)):undefined);
  if(!asset||typeof asset.browser_download_url!=='string'||!asset.browser_download_url.toLowerCase().startsWith('https://github.com/'+normalizeSource(source).toLowerCase()+'/releases/download/'))throw new Error('La nouvelle release ne contient pas d’APK compatible.');
  return {version,notes:typeof r.body==='string'?r.body:'',url:asset.browser_download_url,sha256:typeof asset.digest==='string'&&/^sha256:[a-f0-9]{64}$/i.test(asset.digest)?asset.digest.slice(7):''};
}
