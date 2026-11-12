import { Column, Text } from '@expo/ui/jetpack-compose';
import { createWidget } from 'expo-widgets';

type ProgressProps = {
  level: number;
  totalXp: number;
};

const ProgressWidgetView = (props: ProgressProps) => {
  'widget';
  return (
    <Column>
      <Text>CorXP — Progression</Text>
      <Text>Niveau {props.level}</Text>
      <Text>{props.totalXp} XP</Text>
    </Column>
  );
};

export default createWidget('ProgressWidget', ProgressWidgetView, { level: 1, totalXp: 0 });
