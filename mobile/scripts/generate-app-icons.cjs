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
  const background=style==='legacy'? `<rect width="1024" height="1024" fill="${bg}"/>`:'';
  // Lettres XP épaisses, sans ornement, centrées dans la zone de sécurité Android.
  // Le même monogramme est recoloré selon le thème actif.
  const xColor=mono?'#FFFFFF':accent;
  const pColor=mono?'#FFFFFF':ink;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${background}
    <path d="M260 338 H359 L435 449 L511 338 H609 L489 508 L615 686 H515 L435 568 L355 686 H255 L382 508 Z" fill="${xColor}"/>
    <path d="M625 338 H760 C855 338 906 387 906 474 C906 563 853 612 758 612 H718 V686 H625 Z M718 420 V530 H755 C796 530 813 512 813 475 C813 438 796 420 755 420 Z" fill="${pColor}"/>
  </svg>`;
}
async function run(){
  await mkdir(root,{recursive:true});
  for(const [name,palette] of Object.entries(themes)){
    for(const kind of ['legacy','foreground','monochrome']){
      await sharp(Buffer.from(icon(palette,kind))).png().toFile(path.join(root,`${name}-${kind}.png`));
    }
  }
  console.log('[CorXP] Icônes XP générées pour 6 thèmes.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
