import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Swatch } from '@/components/ColourPicker';
import { IconTile, Panel } from '@/components/kit';
import { FormScroll, KeyboardPane } from '@/components/Keyboard';
import { Button, Field, tap } from '@/components/ui';
import { getBusiness, setPref } from '@/db/repo';
import { applyTheme, buttonColour, THEME_PREF, themeColour, themedStyles, THEMES, useTheme } from '@/lib/appTheme';
import { useData } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';
import { isHex, logoColors, SWATCHES } from '@/templates/color';

const MORE = SWATCHES.filter((c) => !THEMES.some((t) => t.color === c));

export default function AppColour() {
  const theme = useTheme();
  const { data: biz, db } = useData(getBusiness);
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const logo = logoColors(biz?.logo_colors);

  const choose = async (value: string) => {
    const before = theme;
    applyTheme(value);
    try {
      await setPref(db, THEME_PREF, value);
    } catch {
      applyTheme(before);
      Alert.alert('Colour not saved', 'Please try again.');
    }
  };
  const swatches = (list: string[]) => (
    <View style={styles.wrap}>
      {list.map((c) => <Swatch key={c} color={c} size={34} on={themeColour(theme) === c} onPress={() => choose(c)} />)}
    </View>
  );

  return (
    <KeyboardPane style={{ backgroundColor: colors.canvas }}>
      <FormScroll contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}>
      <Panel title="Preview" subtitle="Buttons, icons and charts use this colour.">
        <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
          <View style={styles.tiles}>
            <IconTile name="receipt" size={42} />
            <IconTile name="users" size={42} />
            <IconTile name="items" size={42} />
            <IconTile name="cart" size={42} solid />
            <View style={styles.bars}>
              {[14, 24, 18, 32].map((h, i) => <View key={h} style={[styles.bar, { height: h }, i === 3 && { backgroundColor: colors.accent }]} />)}
            </View>
          </View>
          <View style={styles.buttons}>
            <Button title="New Bill" icon="add" small onPress={() => {}} style={{ flex: 1 }} />
            <Button title="View" kind="soft" small onPress={() => {}} style={{ flex: 1 }} />
          </View>
        </View>
      </Panel>

      <Panel title="Choose a colour">
        <View style={styles.grid}>
          {THEMES.map((t) => {
            const on = t.id === theme;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="radio"
                accessibilityLabel={t.label}
                accessibilityState={{ checked: on }}
                onPress={() => { tap(); choose(t.id); }}
                style={({ pressed }) => [styles.cell, on && styles.cellOn, pressed && { opacity: 0.8 }]}
              >
                <View style={[styles.dot, { backgroundColor: t.color }]}>{on ? <Ionicons name="checkmark" size={18} color="#fff" /> : null}</View>
                <Text style={[styles.name, on && { color: colors.text, fontFamily: fonts.semibold }]} numberOfLines={1}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Panel>

      {logo.length ? <Panel title="From your logo">{swatches(logo)}</Panel> : null}

      <Panel title="Your own colour" subtitle="Pale colours are made a little darker so button text stays clear.">
        {swatches(MORE)}
        <Field
          label="Colour code"
          placeholder="#1F5FBF"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          value={code}
          onChangeText={(v) => {
            const s = `#${v.replace(/[^0-9a-f]/gi, '')}`.toUpperCase();
            setCode(v ? s : '');
            if (isHex(s)) choose(s);
          }}
          hint={isHex(code) && buttonColour(code) !== code ? `Buttons will use ${buttonColour(code)}.` : undefined}
          containerStyle={{ marginTop: 12, marginBottom: 0 }}
        />
      </Panel>
      </FormScroll>
    </KeyboardPane>
  );
}

const styles = themedStyles(() => ({
  page: { paddingVertical: 12 },
  preview: { gap: 12 },
  tiles: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bars: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', gap: 5 },
  bar: { width: 12, borderRadius: 3, backgroundColor: colors.tint },
  buttons: { flexDirection: 'row', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: { width: '33.33%', alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
  cellOn: { backgroundColor: colors.tintSoft, borderColor: colors.accent },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginLeft: -4 },
}));
