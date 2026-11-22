export type ColorMode = 'light' | 'dark';
export type Theme = 'dark' | 'earth' | 'ocean' | 'forest' | 'ember' | 'neon';
export type UiPalette = {
  bg:string;card:string;raised:string;text:string;muted:string;line:string;
  accent:string;secondary:string;highlight:string;
};

const surfaces = {
  light: {bg:'#F4EFE5',card:'#FFFCF6',raised:'#E8E0D3',text:'#241F1A',muted:'#5D5348',line:'#B5A99A'},
  dark: {bg:'#151515',card:'#242323',raised:'#343232',text:'#FBF5EA',muted:'#C9C0B4',line:'#625D56'},
} as const;

type Colors = Pick<UiPalette,'accent'|'secondary'|'highlight'>;
const accents: Record<Theme,Record<ColorMode,Colors>> = {
  dark:{
    light:{accent:'#57398E',secondary:'#8B450F',highlight:'#ECE2F8'},
    dark:{accent:'#C9B5FF',secondary:'#F4BB79',highlight:'#33284A'},
  },
  earth:{
    light:{accent:'#953D2A',secondary:'#245E57',highlight:'#F7E3D8'},
    dark:{accent:'#FFAA91',secondary:'#8FD6BD',highlight:'#442B26'},
  },
  ocean:{
    light:{accent:'#075776',secondary:'#82480F',highlight:'#DDEFF3'},
    dark:{accent:'#83D5F7',secondary:'#FFD08B',highlight:'#223844'},
  },
  forest:{
    light:{accent:'#285D39',secondary:'#713F81',highlight:'#DFEEDF'},
    dark:{accent:'#ACE4AB',secondary:'#E1BAFF',highlight:'#283B2D'},
  },
  ember:{
    light:{accent:'#953626',secondary:'#59408F',highlight:'#F8E2DA'},
    dark:{accent:'#FFB297',secondary:'#C9B6FF',highlight:'#482D28'},
  },
  neon:{
    light:{accent:'#005D59',secondary:'#913061',highlight:'#DBEFE9'},
    dark:{accent:'#70E9D5',secondary:'#FFA8D9',highlight:'#203A36'},
  },
};

export function paletteFor(theme:Theme,mode:ColorMode):UiPalette {
  return {...surfaces[mode],...(accents[theme]??accents.dark)[mode]};
}

export function resolveColorMode(value:string|undefined,theme:Theme):ColorMode {
  if(value==='dark'||value==='light')return value;
  return theme==='earth'?'light':'dark';
}
