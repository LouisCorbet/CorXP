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
  <path d="M270 576 Q293 450 380 392 M754 576 Q731 450 644 392" fill="none" stroke="${edge}" stroke-width="13" stroke-linecap="round" opacity="0.8"/>
  <path d="M306 508 Q255 470 272 439 Q321 462 322 489 M336 445 Q303 402 327 382 Q370 418 357 447 M718 508 Q769 470 752 439 Q703 462 702 489 M688 445 Q721 402 697 382 Q654 418 667 447" fill="${edge}" opacity="0.88"/>
  <rect x="352" y="489" width="320" height="46" rx="19" fill="${color}"/>
  <rect x="320" y="426" width="57" height="171" rx="21" fill="${color}"/>
  <rect x="377" y="397" width="73" height="229" rx="26" fill="${edge}"/>
  <rect x="574" y="397" width="73" height="229" rx="26" fill="${edge}"/>
  <rect x="647" y="426" width="57" height="171" rx="21" fill="${color}"/>
  <path d="M440 686 L512 736 L584 686 M455 731 L512 770 L569 731" stroke="${edge}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </svg>`;
}
async function run(){
  await mkdir(root,{recursive:true});
  for(const [name,palette] of Object.entries(themes)){
    for(const kind of ['legacy','foreground','monochrome']){
      await sharp(Buffer.from(icon(palette,kind))).png().toFile(path.join(root,`${name}-${kind}.png`));
    }
  }
  console.log('[CorXP] Icônes Android générées pour 6 thèmes.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
