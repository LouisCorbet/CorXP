import { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { initializeDatabase } from './src/data/database';
import ProgressWidget from './src/widgets/ProgressWidget';

export default function App() {
  const [databaseStatus, setDatabaseStatus] = useState('Initialisation…');

  useEffect(() => {
    try {
      initializeDatabase();
      setDatabaseStatus('SQLite prête — données locales');
      ProgressWidget.updateSnapshot({ level: 1, totalXp: 0 });
    } catch (error) {
      setDatabaseStatus('Erreur lors de l’initialisation locale');
      console.error('CorXP initialisation', error);
    }
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>LA VIE EST UN RPG</Text>
        <Text style={styles.title}>Cor<Text style={styles.accent}>XP</Text></Text>
        <Text style={styles.subtitle}>Progression réelle. Compétences. Succès.</Text>
        <View style={styles.hero}>
          <Text style={styles.muted}>PROFIL LOCAL</Text>
          <Text style={styles.level}>Niveau 1</Text>
          <View style={styles.track}><View style={styles.fill} /></View>
          <Text style={styles.note}>0 XP — Démonstration technique, sans données métier</Text>
        </View>
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Socle initial opérationnel</Text>
          <Text style={styles.item}>• Application React Native + Expo</Text>
          <Text style={styles.item}>• {databaseStatus}</Text>
          <Text style={styles.item}>• Widget natif Android « CorXP — Progression »</Text>
          <Text style={styles.item}>• Moteur XP TypeScript testable</Text>
        </View>
        <Text style={styles.footer}>Le moteur de progression et les modules seront construits à partir des spécifications produit.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#101322' },
  content: { paddingHorizontal: 24, paddingVertical: 48, gap: 18 },
  eyebrow: { color: '#B5ADFF', fontSize: 12, fontWeight: '700', letterSpacing: 3 },
  title: { color: '#FFFFFF', fontSize: 56, fontWeight: '900', letterSpacing: -2 },
  accent: { color: '#B6A4FF' },
  subtitle: { color: '#B6BAD2', fontSize: 16, marginBottom: 18 },
  hero: { padding: 24, borderRadius: 22, backgroundColor: '#222641', gap: 12, borderWidth: 1, borderColor: '#363958' },
  muted: { color: '#B6BAD2', letterSpacing: 2, fontSize: 11, fontWeight: '700' },
  level: { color: '#FFFFFF', fontSize: 34, fontWeight: '800' },
  track: { backgroundColor: '#42415D', height: 12, borderRadius: 12, overflow: 'hidden' },
  fill: { backgroundColor: '#C2AEFF', width: '0%', height: '100%' },
  note: { color: '#D0D3E5', fontSize: 12 },
  panel: { backgroundColor: '#1A1D33', borderRadius: 20, padding: 22, gap: 14 },
  panelTitle: { color: '#FFFFFF', fontWeight: '700', fontSize: 18 },
  item: { color: '#D0D3E5', fontSize: 14 },
  footer: { color: '#8E94AC', fontSize: 12, lineHeight: 20 }
});
