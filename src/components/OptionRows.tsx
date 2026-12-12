import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { themedStyles } from '@/lib/appTheme';
import { colors } from '@/lib/theme';
import type { FontChoice } from '@/templates/options';
import { Chip, T, tap } from './ui';

export function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <T style={{ flex: 1, fontSize: 14 }}>{label}</T>
      <Switch
        thumbColor="#fff"
        accessibilityLabel={label}
        value={value}
        onValueChange={(v) => {
          tap();
          onChange(v);
        }}
        trackColor={{ true: colors.accent, false: colors.paperSunk }}
      />
    </View>
  );
}

export function ChoiceRow<V extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [V, string])[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <T v="small" style={{ marginBottom: 6, fontSize: 12.5 }}>{label}</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {options.map(([v, l]) => <Chip key={v} label={l} active={v === value} onPress={() => onChange(v)} />)}
      </ScrollView>
    </View>
  );
}

export const FONT_CHOICES: readonly (readonly [FontChoice, string])[] = [['auto', 'As designed'], ['sans', 'Clean'], ['serif', 'Classic'], ['round', 'Rounded'], ['mono', 'Typed']];

const styles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
}));
