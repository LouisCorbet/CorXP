import { Column, Row, Text, LinearProgressIndicator } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxWidth, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

type ProgressProps = {
  level: number;
  totalXp: number;
  earnedInLevel: number;
  requiredForNext: number;
  bgColor: string;
  cardColor: string;
  accentColor: string;
  textColor: string;
  mutedColor: string;
};

const ProgressWidgetView = (props: ProgressProps) => {
  'widget';
  const fraction = props.requiredForNext > 0
    ? Math.max(0, Math.min(1, props.earnedInLevel / props.requiredForNext)) : 0;
  const remaining = Math.max(0, Math.round((props.requiredForNext - props.earnedInLevel)*100)/100);
  return (
    <Column modifiers={[fillMaxWidth(), background(props.bgColor), paddingAll(6)]}>
      <Column modifiers={[fillMaxWidth(), background(props.cardColor), cornerRadius(16), paddingAll(12)]}>
        <Row verticalAlignment="center">
          <Text style={{ fontSize: 29 }} color={props.accentColor}>🏋</Text>
          <Column modifiers={[paddingAll(8)]}>
            <Text style={{ fontSize: 18, fontWeight: 'bold' }} color={props.textColor}>
              Niveau {props.level}
            </Text>
            <Text style={{ fontSize: 12 }} color={props.mutedColor}>
              {props.totalXp} XP cumulées
            </Text>
          </Column>
        </Row>
        <LinearProgressIndicator progress={fraction} color={props.accentColor} modifiers={[fillMaxWidth()]} />
        <Text style={{ fontSize: 11 }} color={props.mutedColor}>
          {props.earnedInLevel} / {props.requiredForNext} XP · {remaining} restantes
        </Text>
      </Column>
    </Column>
  );
};

export default createWidget('ProgressWidget', ProgressWidgetView, {
  level:1,totalXp:0,earnedInLevel:0,requiredForNext:100,
  bgColor:'#101322',cardColor:'#30374F',accentColor:'#B6A4FF',textColor:'#F3F0FF',mutedColor:'#B6BAD2'
});
