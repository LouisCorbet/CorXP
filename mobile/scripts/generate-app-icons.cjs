// Génération déterministe des icônes Android lors de npm install.
// L'image est déclinée dans les six palettes CorXP (icône normale, adaptative, monochrome).
const sharp=require('sharp');
const {mkdir}=require('node:fs/promises');
const path=require('node:path');
const root=path.resolve(__dirname,'../assets/icons');
const themes={
  dark:{bg:'#101322',accent:'#B6A4FF',ink:'#F3F0FF'},
  earth:{bg:'#F3EBDD',accent:'#B45E43',ink:'#342E27'},
  ocean:{bg:'#091B30',accent:'#43C8E7',ink:'#E5F5FF'},
  forest:{bg:'#10271D',accent:'#A7DA78',ink:'#E9F7E8'},
  ember:{bg:'#251517',accent:'#FFA566',ink:'#FFF0DE'},
  neon:{bg:'#0A0A18',accent:'#E45BFF',ink:'#F6EFFF'}
};
function icon({bg,accent,ink},style='foreground'){
  const mono=style==='monochrome';
  const color=mono?'#FFFFFF':ink,edge=mono?'#FFFFFF':accent;
  const background=style==='legacy'? `<rect width="1024" height="1024" fill="${bg}"/>`:'';
  // Le dessin reste au centre de la zone de sécurité des icônes adaptatives Android.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${background}
  <circle cx="512" cy="512" r="300" fill="${mono?'none':accent}" fill-opacity="${mono?'0':'0.11'}" stroke="${edge}" stroke-width="24"/>
  <circle cx="512" cy="512" r="258" fill="none" stroke="${edge}" stroke-opacity="${mono?'1':'0.38'}" stroke-width="8"/>
  <path d="M512 284 L529 330 L576 346 L529 363 L512 409 L495 363 L448 346 L495 330Z" fill="${edge}"/>
  <!-- Crystal of experience: single brand shape for every domain -->
  <path d="M512 258 L665 366 L705 518 L512 750 L319 518 L359 366 Z" fill="${edge}" opacity="${mono?'1':'0.9'}"/>
  <path d="M512 258 L512 750 L319 518 L359 366 Z" fill="${color}" opacity="${mono?'1':'0.8'}"/>
  <path d="M359 366 L665 366 L705 518 L319 518 Z" fill="${edge}" opacity="${mono?'1':'0.45'}"/>
  <path d="M359 366 L512 430 L665 366 M319 518 L512 430 L705 518 M512 430 L512 750" fill="none" stroke="${mono?bg:color}" stroke-opacity="${mono?'0.13':'0.75'}" stroke-width="13" stroke-linejoin="round"/>
  <path d="M512 197 L527 227 L559 241 L527 254 L512 285 L497 254 L465 241 L497 227 Z" fill="${color}"/>
  <path d="M254 349 L264 368 L286 377 L264 387 L254 406 L245 387 L223 377 L245 368 Z M770 349 L780 368 L802 377 L780 387 L770 406 L760 387 L738 377 L760 368 Z" fill="${edge}"/>
  <path d="M421 803 L512 864 L603 803 M447 858 L512 901 L577 858" stroke="${edge}" stroke-width="20" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;
}
async function run(){
  await mkdir(root,{recursive:true});
  for(const [name,palette] of Object.entries(themes)){
    for(const kind of ['legacy','foreground','monochrome']){
      await sharp(Buffer.from(icon(palette,kind))).png().toFile(path.join(root,`${name}-${kind}.png`));
    }
  }
  console.log('[CorXP] Icônes cristal générées pour 6 thèmes.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
