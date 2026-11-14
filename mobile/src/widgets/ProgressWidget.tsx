import { Box, Button, Column, Image, Row, Text, LinearProgressIndicator } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxWidth, paddingAll, size } from '@expo/ui/jetpack-compose/modifiers';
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
  accentIconUri: string;
  inkIconUri: string;
};

const ProgressWidgetView = (props: ProgressProps) => {
  'widget';
  const fraction = props.requiredForNext > 0
    ? Math.max(0, Math.min(1, props.earnedInLevel / props.requiredForNext)) : 0;
  const remaining = Math.max(0, Math.round((props.requiredForNext - props.earnedInLevel) * 100) / 100);
  return (
    // Pas de fond sur le conteneur extérieur : il créait un rectangle opaque
    // visible autour des quatre coins arrondis de la carte.
    <Button {...({target:"open"} as any)} modifiers={[fillMaxWidth()]}>
      <Column modifiers={[fillMaxWidth(), cornerRadius(17), background(props.cardColor), paddingAll(11)]}>
        <Row verticalAlignment="center">
          <Box contentAlignment="center" modifiers={[size(52, 52)]}>
            {props.accentIconUri ? <Image
              source={{ uri: props.accentIconUri }}
              tint={props.accentColor}
              contentDescription="Musculation"
              modifiers={[size(52, 52)]}
            /> : <Text color={props.accentColor} style={{fontSize:12,fontWeight:"bold"}}>MUSCU</Text>}
            {props.inkIconUri ? <Image
              source={{ uri: props.inkIconUri }}
              tint={props.textColor}
              contentDescription={null}
              modifiers={[size(52, 52)]}
            /> : null}
          </Box>
          <Column modifiers={[paddingAll(7)]}>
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
    </Button>
  );
};

export default createWidget('ProgressWidget', ProgressWidgetView, {
  level: 1, totalXp: 0, earnedInLevel: 0, requiredForNext: 100,
  bgColor: '#101322', cardColor: '#30374F', accentColor: '#B6A4FF',
  textColor: '#F3F0FF', mutedColor: '#B6BAD2',
  accentIconUri: '', inkIconUri: ''
});
