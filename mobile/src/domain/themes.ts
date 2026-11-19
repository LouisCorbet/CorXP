export type UiPalette={bg:string;card:string;raised:string;text:string;muted:string;accent:string;secondary:string;line:string};
export const PALETTES:Record<'dark'|'earth'|'ocean'|'forest'|'ember'|'neon',UiPalette>={
  dark:{bg:'#101322',card:'#24263D',raised:'#25434A',text:'#F3F0FF',muted:'#BFC6D8',accent:'#C8B3FF',secondary:'#F2BD82',line:'#465368'},
  earth:{bg:'#F3EBDD',card:'#FFF9EF',raised:'#DCE9DE',text:'#342E27',muted:'#685F54',accent:'#A84F36',secondary:'#386E77',line:'#C6C8B4'},
  ocean:{bg:'#091B30',card:'#183346',raised:'#463B52',text:'#E5F5FF',muted:'#C3C8DB',accent:'#66E1CC',secondary:'#F5BB79',line:'#5A637D'},
  forest:{bg:'#10271D',card:'#283E37',raised:'#4A3C53',text:'#F5F4E8',muted:'#C9C3CB',accent:'#F2CB83',secondary:'#C1AFF2',line:'#706078'},
  ember:{bg:'#251517',card:'#3D2932',raised:'#28444B',text:'#FFF0DE',muted:'#D5C0C2',accent:'#FFC38B',secondary:'#7AD9CF',line:'#68747B'},
  neon:{bg:'#0A0A18',card:'#28213F',raised:'#173F50',text:'#F6EFFF',muted:'#C1C6E1',accent:'#71E9DB',secondary:'#F2A5DD',line:'#5F648C'}
};
