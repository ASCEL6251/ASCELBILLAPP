import { Ionicons } from '@expo/vector-icons';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap } from '@/components/ui';
import { themedStyles, useTheme } from '@/lib/appTheme';
import { colors, fonts } from '@/lib/theme';

const ROWS: [string, boolean, boolean][] = [
  ['Unlimited sale & purchase invoices', true, true],
  ['Parties, items & stock tracking', true, true],
  ['Payment-In / Payment-Out, expenses', true, true],
  ['WhatsApp sharing & PDF print', true, true],
  ['Local backup & restore', true, true],
  ['All bill and card designs', false, true],
  ['Thermal printer layouts', false, true],
  ['Advanced reports (P&L, GST, stock)', false, true],
  ['Multiple companies', false, true],
  ['Priority support from Ascelstack', false, true],
];

export default function Pro() {
  useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
        <View style={styles.crown}><Ionicons name="diamond" size={22} color={colors.warn} /></View>
        <Text style={styles.title}>Ascel Bill Pro</Text>
        <Text style={styles.sub}>Everything you need to bill faster, look professional and grow your business.</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.headRow}>
          <Text style={[styles.cell, { flex: 1, textAlign: 'left', fontFamily: fonts.semibold }]}>Features</Text>
          <Text style={[styles.cell, styles.colHead]}>Free</Text>
          <Text style={[styles.cell, styles.colHead, { color: colors.gold }]}>Pro</Text>
        </View>
        {ROWS.map(([label, free, pro]) => (
          <View key={label} style={styles.row}>
            <Text style={[styles.cell, { flex: 1, textAlign: 'left' }]}>{label}</Text>
            <View style={styles.col}><Ionicons name={free ? 'checkmark-circle' : 'close-circle-outline'} size={19} color={free ? colors.success : colors.textFaint} /></View>
            <View style={styles.col}><Ionicons name={pro ? 'checkmark-circle' : 'close-circle-outline'} size={19} color={pro ? colors.gold : colors.textFaint} /></View>
          </View>
        ))}
      </View>

      <View style={styles.note}>
        <Ionicons name="gift-outline" size={18} color={colors.accent} />
        <Text style={styles.noteText}>Early access: every Pro feature is unlocked for free while Ascel Bill is in beta.</Text>
      </View>

      <Pressable
        onPress={() => { tap(); Alert.alert('You are all set', 'All Pro features are already unlocked during early access. We will let you know before plans start.'); }}
        style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="diamond" size={16} color="#fff" />
        <Text style={styles.ctaText}>Get Pro</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = themedStyles(() => ({
  hero: { backgroundColor: colors.canvas, paddingHorizontal: 20, paddingBottom: 20, alignItems: 'center' },
  crown: { width: 48, height: 48, borderRadius: 10, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 21, letterSpacing: -0.4, color: colors.text, marginTop: 14 },
  sub: { fontFamily: fonts.body, fontSize: 13.5, color: colors.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  card: { backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.line, marginHorizontal: 16, paddingVertical: 4 },
  headRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.lineStrong },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11 },
  cell: { fontFamily: fonts.body, fontSize: 13.5, color: colors.text, textAlign: 'center' },
  colHead: { width: 56, fontFamily: fonts.bold },
  col: { width: 56, alignItems: 'center' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.tintSoft, borderRadius: 8, padding: 12, marginHorizontal: 16, marginTop: 12 },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: 12.5, color: colors.ink },
  cta: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', height: 46, borderRadius: 8, backgroundColor: colors.accent, marginHorizontal: 16, marginTop: 20 },
  ctaText: { fontFamily: fonts.bold, fontSize: 15, color: '#fff' },
}));
