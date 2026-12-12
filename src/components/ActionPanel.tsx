// The action area in the middle of Home: three money actions that never move,
// then a fixed grid of shortcuts. Nothing scrolls sideways, so nothing is hidden.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { themedStyles } from '@/lib/appTheme';
import { MAX_SHORTCUTS, SHORTCUTS } from '@/lib/shortcuts';
import { colors, fonts } from '@/lib/theme';
import { Glyph, GlyphName } from './Glyph';
import { IconTile, QuickLink, TileGrid } from './kit';
import { Sheet, tap } from './ui';

export function ActionPanel({ primary, links, onEdit }: { primary: { label: string; onPress: () => void }; links: QuickLink[]; onEdit?: () => void }) {
  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={primary.label}
          onPress={() => { tap(); primary.onPress(); }}
          style={({ pressed }) => [{ flex: 1.5 }, pressed && styles.pressed]}
        >
          <View style={styles.primary}>
            <Ionicons name="add" size={19} color="#fff" />
            <Text style={styles.primaryText} numberOfLines={1}>{primary.label}</Text>
          </View>
        </Pressable>
        <MoneyBtn icon="cashIn" label="Received" tone={colors.success} onPress={() => router.push('/payment?direction=in')} />
        <MoneyBtn icon="cashOut" label="Paid" tone={colors.danger} onPress={() => router.push('/payment?direction=out')} />
      </View>
      <View style={styles.head}>
        <Text style={styles.title}>Shortcuts</Text>
        {onEdit ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Edit shortcuts" hitSlop={12} onPress={() => { tap(); onEdit(); }}>
            <Text style={styles.edit}>Edit</Text>
          </Pressable>
        ) : null}
      </View>
      <TileGrid links={links} bare />
    </View>
  );
}

function MoneyBtn({ icon, label, tone, onPress }: { icon: GlyphName; label: string; tone: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [styles.money, pressed && styles.pressed]}
    >
      <Glyph name={icon} size={18} color={tone} accent={tone} />
      <Text style={styles.moneyText} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

/** Pick which actions sit on Home. Changes apply at once; numbers show the order. */
export function ShortcutSheet({ visible, selected, onChange, onClose }: { visible: boolean; selected: string[]; onChange: (keys: string[]) => void; onClose: () => void }) {
  const full = selected.length >= MAX_SHORTCUTS;
  return (
    <Sheet visible={visible} onClose={onClose} title="Your shortcuts">
      <Text style={styles.help}>
        Tap to add or remove. {selected.length} of {MAX_SHORTCUTS} chosen.
      </Text>
      <View style={styles.grid}>
        {SHORTCUTS.map((s) => {
          const at = selected.indexOf(s.key);
          const on = at >= 0;
          const locked = on ? selected.length === 1 : full;
          return (
            <Pressable
              key={s.key}
              accessibilityRole="checkbox"
              accessibilityLabel={`Pin ${s.label}`}
              accessibilityState={{ checked: on, disabled: locked }}
              disabled={locked}
              onPress={() => { tap(); onChange(on ? selected.filter((k) => k !== s.key) : [...selected, s.key]); }}
              style={[styles.cell, locked && !on && { opacity: 0.4 }]}
            >
              <View>
                <IconTile name={s.icon} tone={s.tone} size={46} />
                {on ? <View style={styles.badge}><Text style={styles.badgeText}>{at + 1}</Text></View> : null}
              </View>
              <Text style={[styles.cellText, on && { fontFamily: fonts.semibold, color: colors.ink }]} numberOfLines={2}>{s.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = themedStyles(() => ({
  pressed: { opacity: 0.86, transform: [{ scale: 0.98 }] },
  panel: { marginHorizontal: 16, marginTop: 10, marginBottom: 10, padding: 10, backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', gap: 8 },
  primary: { height: 44, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 8, backgroundColor: colors.accent },
  primaryText: { fontFamily: fonts.medium, fontSize: 14, color: '#fff' },
  money: { flex: 1.1, height: 44, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  moneyText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginHorizontal: 6 },
  title: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textFaint },
  edit: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.accentText },
  help: { fontFamily: fonts.body, fontSize: 13.5, color: colors.textMuted, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.line, paddingVertical: 8 },
  cell: { width: '25%', alignItems: 'center', paddingVertical: 8, gap: 6 },
  cellText: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 14, minHeight: 28, color: colors.textMuted, textAlign: 'center', paddingHorizontal: 2 },
  badge: { position: 'absolute', top: -5, right: -5, minWidth: 19, height: 19, borderRadius: 8, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, fontSize: 9.5, color: '#fff' },
}));
