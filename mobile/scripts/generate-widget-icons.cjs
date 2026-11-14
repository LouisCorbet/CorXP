// Reproduction exacte des primitives de DomainArt (src/components/Art.tsx).
// Deux couches blanches recolorées par le widget avec accentColor et textColor.
// Ne pas remplacer par une autre icône : toute modification de DomainArt doit
// être répercutée ici pour conserver le même visuel dans l'application et le widget.
const sharp=require('sharp');
const path=require('node:path');
const {mkdir}=require('node:fs/promises');
const dir=path.resolve(__dirname,'../src/widgets/assets');

function layer(kind){
  const accent=kind==='accent';
  const content=accent
    ? `<circle cx="50" cy="50" r="44" fill="#fff" opacity="0.14"/>
       <circle cx="50" cy="50" r="39" fill="none" stroke="#fff" stroke-width="2"/>
       ${[22,30,70,78].map((x,i)=>`<rect x="${x-3}" y="${i===0||i===3?35:30}" width="6" height="${i===0||i===3?30:40}" rx="2" fill="#fff"/>`).join('')}
       <path d="M38 67 L50 76 L62 67" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/> `
    : '<line x1="20" y1="50" x2="80" y2="50" stroke="#fff" stroke-width="8" stroke-linecap="round"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">${content}</svg>`;
}
// Mêmes formes et mêmes couches que EntretienArt(skill="domain") sur l'accueil.
// Accent = cercle + bâtiment, ink = toiture + porte, shade = étincelle.
function entretienLayer(kind){
 const content=kind==='accent'
  ? `<circle cx="50" cy="50" r="46" fill="#fff" opacity=".14"/>
     <circle cx="50" cy="50" r="42" stroke="#fff" stroke-width="2" fill="none"/>
     <path d="M21 51 L50 26 L79 51 V78 H21 Z" fill="#fff"/>`
  : kind==='ink'
  ? `<path d="M17 51 L50 22 L83 51" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
     <rect x="43" y="53" width="15" height="25" rx="3" fill="#fff"/>`
  : `<path d="M73 21 L76 29 L84 32 L76 35 L73 43 L70 35 L62 32 L70 29 Z" fill="#fff"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">${content}</svg>`;
}
async function run(){
  await mkdir(dir,{recursive:true});
  for(const kind of ['accent','ink']){
    await sharp(Buffer.from(layer(kind))).png().toFile(path.join(dir,`domain-${kind}.png`));
  }
  for(const kind of ['accent','ink','shade']){
    await sharp(Buffer.from(entretienLayer(kind))).png().toFile(path.join(dir,`entretien-${kind}.png`));
  }
  console.log('[CorXP] Widgets : illustrations Musculation et Entretien générées.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
