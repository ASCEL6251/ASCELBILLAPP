import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { themedStyles } from '@/lib/appTheme';
import { colors } from '@/lib/theme';
import { isHex, SWATCHES } from '@/templates/color';
import { Field, T, tap } from './ui';

export function Swatch({ color, on, onPress, size = 30 }: { color: string; on?: boolean; onPress: () => void; size?: number }) {
  const [a, b] = color.split('|');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Colour ${a}${b ? ` and ${b}` : ''}`}
      accessibilityState={{ selected: on }}
      hitSlop={4}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[styles.ring, { borderRadius: size }, on && { borderColor: colors.text }]}
    >
      <View style={[styles.dot, { width: size, height: size, borderRadius: size, backgroundColor: a }]}>
        {b ? <View style={[styles.half, { backgroundColor: b }]} /> : null}
      </View>
    </Pressable>
  );
}

/** Logo colours first, then the design's own, then a full range, then any colour code. */
export function ColourPicker({ value, onChange, logo, palette }: { value: string; onChange: (c: string) => void; logo: string[]; palette: string[] }) {
  const [code, setCode] = useState('');
  const fromLogo = logo.length > 1 ? [logo.slice(0, 2).join('|'), `${logo[1]}|${logo[0]}`, ...logo] : logo;
  const group = (label: string, list: string[]) =>
    list.length ? (
      <View style={{ marginBottom: 14 }}>
        <T v="small" style={styles.label}>{label}</T>
        <View style={styles.wrap}>
          {list.map((c) => <Swatch key={c} color={c} on={c === value} onPress={() => onChange(c)} />)}
        </View>
      </View>
    ) : null;
  return (
    <View>
      {logo.length ? group('From your logo', fromLogo) : (
        <View style={styles.hint}>
          <Ionicons name="color-palette-outline" size={16} color={colors.accentText} />
          <T v="small" style={{ flex: 1, color: colors.accentText }}>Add your logo in Business profile and its colours appear here.</T>
        </View>
      )}
      {group('Made for this design', palette)}
      {group('More colours', SWATCHES.filter((c) => !palette.includes(c)))}
      <Field
        label="Your own colour code"
        placeholder="#1F5FBF"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={7}
        value={code}
        onChangeText={(v) => {
          const s = `#${v.replace(/[^0-9a-f]/gi, '')}`.toUpperCase();
          setCode(v ? s : '');
          if (isHex(s)) onChange(s);
        }}
        containerStyle={{ marginBottom: 0 }}
      />
    </View>
  );
}

const styles = themedStyles(() => ({
  ring: { padding: 2, borderWidth: 2, borderColor: 'transparent' },
  dot: { overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  half: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '50%' },
  label: { marginBottom: 6, fontSize: 12.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginLeft: -4 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.tintSoft, borderRadius: 8, padding: 10, marginBottom: 14 },
}));
