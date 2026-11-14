// Icône de musculation dédiée au widget : haltère lisible en petit format.
// Générée à chaque installation pour éviter d'afficher une ancienne illustration.
const sharp=require('sharp');
const path=require('node:path');
const {mkdir}=require('node:fs/promises');
const dir=path.resolve(__dirname,'../src/widgets/assets');
function layer(kind){
 const accent=kind==='accent';
 const shapes=accent
  ? '<rect x="12" y="35" width="12" height="30" rx="3" fill="#fff"/><rect x="76" y="35" width="12" height="30" rx="3" fill="#fff"/><rect x="26" y="27" width="12" height="46" rx="4" fill="#fff"/><rect x="62" y="27" width="12" height="46" rx="4" fill="#fff"/>'
  : '<rect x="33" y="45" width="34" height="10" rx="3" fill="#fff"/>';
 return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">${shapes}</svg>`;
}
async function run(){await mkdir(dir,{recursive:true});for(const kind of ['accent','ink'])await sharp(Buffer.from(layer(kind))).png().toFile(path.join(dir,`domain-${kind}.png`));console.log('[CorXP] Icône haltère du widget générée.');}
run().catch(e=>{console.error(e);process.exitCode=1});
