import { Box, Button, Column, Image, Row, Text, LinearProgressIndicator } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxWidth, paddingAll, size } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

type EntretienWidgetProps={
 level:number;totalXp:number;earnedInLevel:number;requiredForNext:number;
 cardColor:string;accentColor:string;textColor:string;mutedColor:string;accentIconUri:string;inkIconUri:string;shadeIconUri:string;
};
const EntretienWidgetView=(props:EntretienWidgetProps)=>{
 'widget';
 const fraction=props.requiredForNext>0?Math.max(0,Math.min(1,props.earnedInLevel/props.requiredForNext)):0;
 const remaining=Math.max(0,Math.round(props.requiredForNext-props.earnedInLevel));
 return <Button {...({target:'open'} as any)} modifiers={[fillMaxWidth()]}>
  <Column modifiers={[fillMaxWidth(),cornerRadius(17),background(props.cardColor),paddingAll(11)]}>
   <Row verticalAlignment="center">
    <Box contentAlignment="center" modifiers={[size(52,52)]}>
     {props.accentIconUri?<Image source={{uri:props.accentIconUri}} tint={props.accentColor} contentDescription="Entretien" modifiers={[size(52,52)]}/>:null}
     {props.inkIconUri?<Image source={{uri:props.inkIconUri}} tint={'#F6F4FF'} contentDescription={null} modifiers={[size(52,52)]}/>:null}
     {props.shadeIconUri?<Image source={{uri:props.shadeIconUri}} tint={'#70C7B5'} contentDescription={null} modifiers={[size(52,52)]}/>:null}
    </Box>
    <Column modifiers={[paddingAll(7)]}>
     <Text color={props.accentColor} style={{fontSize:13,fontWeight:'bold'}}>ENTRETIEN</Text>
     <Text color={props.textColor} style={{fontSize:18,fontWeight:'bold'}}>Niveau {props.level}</Text>
     <Text color={props.mutedColor} style={{fontSize:12}}>{props.totalXp} XP cumulées</Text>
    </Column>
   </Row>
   <LinearProgressIndicator progress={fraction} color={props.accentColor} modifiers={[fillMaxWidth()]}/>
   <Text color={props.mutedColor} style={{fontSize:11}}>{props.earnedInLevel} / {props.requiredForNext} XP · {remaining} restantes</Text>
  </Column>
 </Button>;
};
export default createWidget('EntretienProgressWidget',EntretienWidgetView,{
 level:1,totalXp:0,earnedInLevel:0,requiredForNext:10,
 cardColor:'#30374F',accentColor:'#B6A4FF',textColor:'#F3F0FF',mutedColor:'#B6BAD2',accentIconUri:'',inkIconUri:'',shadeIconUri:''
});
