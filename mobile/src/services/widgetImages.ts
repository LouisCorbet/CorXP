import { Asset } from 'expo-asset';
import { Directory, File } from 'expo-file-system';
import { widgetsDirectory } from 'expo-widgets';

/**
 * Le runtime widget n'a pas accès à require() ni au sandbox de l'app.
 * Préparer les deux couches PNG dans le répertoire partagé, puis
 * transmettre leurs URI comme propriétés au widget.
 */
export async function prepareDomainWidgetImages():Promise<{accentIconUri:string;inkIconUri:string}> {
  if(!widgetsDirectory)return {accentIconUri:'',inkIconUri:''};
  const directory=new Directory(widgetsDirectory);
  if(!directory.exists)directory.create({idempotent:true,intermediates:true});
  const assets=[
    {module:require('../widgets/assets/domain-accent.png'),file:'musculation-domain-art-accent-v4.png'},
    {module:require('../widgets/assets/domain-ink.png'),file:'musculation-domain-art-ink-v4.png'}
  ];
  const uris:string[]=[];
  for(const item of assets){
    const asset=Asset.fromModule(item.module);
    await asset.downloadAsync();
    if(!asset.localUri)throw new Error('Illustration CorXP introuvable : '+item.file);
    const target=new File(directory,item.file);
    // Toujours remplacer l'ancienne image partagée après une mise à jour de l'application.
    if(target.exists)target.delete();
    await new File(asset.localUri).copy(target);
    uris.push(target.uri);
  }
  return {accentIconUri:uris[0],inkIconUri:uris[1],shadeIconUri:uris[2]};
}

/** Cristal générique partagé avec le widget de progression globale.
 * require() s'exécute uniquement dans l'application, jamais dans le runtime widget.
 * La version monochrome est recolorée par le widget aux couleurs du profil.
 */
export async function prepareGlobalWidgetImage():Promise<{crystalIconUri:string}> {
  if(!widgetsDirectory)return {crystalIconUri:''};
  const directory=new Directory(widgetsDirectory);
  if(!directory.exists)directory.create({idempotent:true,intermediates:true});
  const asset=Asset.fromModule(require('../../assets/icons/dark-monochrome.png'));
  await asset.downloadAsync();
  if(!asset.localUri)throw new Error('Cristal CorXP introuvable');
  const target=new File(directory,'corxp-global-crystal.png');
  // Copie à chaque changement de bundle pour que la version affichée suive les mises à jour.
  if(target.exists)target.delete();
  await new File(asset.localUri).copy(target);
  return {crystalIconUri:target.uri};
}

/** Illustration identique au dessin EntretienArt de l'application, en trois couches teintables. */
export async function prepareEntretienWidgetImages():Promise<{accentIconUri:string;inkIconUri:string;shadeIconUri:string}> {
 if(!widgetsDirectory)return {accentIconUri:'',inkIconUri:'',shadeIconUri:''};
 const directory=new Directory(widgetsDirectory);
 if(!directory.exists)directory.create({idempotent:true,intermediates:true});
 const assets=[
  {module:require('../widgets/assets/entretien-accent.png'),file:'corxp-entretien-accent-v2.png'},
  {module:require('../widgets/assets/entretien-ink.png'),file:'corxp-entretien-ink-v2.png'},
  {module:require('../widgets/assets/entretien-shade.png'),file:'corxp-entretien-shade-v2.png'}
 ];
 const uris:string[]=[];
 for(const item of assets){
  const asset=Asset.fromModule(item.module);
  await asset.downloadAsync();
  if(!asset.localUri)throw new Error('Illustration Entretien introuvable : '+item.file);
  const target=new File(directory,item.file);
  if(target.exists)target.delete();
  await new File(asset.localUri).copy(target);
  uris.push(target.uri);
 }
 return {accentIconUri:uris[0],inkIconUri:uris[1],shadeIconUri:uris[2]};
}
