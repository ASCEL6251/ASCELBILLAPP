import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { themedStyles } from '@/lib/appTheme';
import { colors, fonts } from '@/lib/theme';
import { GROUPS, resolveColor, SIZES, TEMPLATES, type Group, type TemplateDef } from '@/templates';
import { TemplateThumb } from './TemplateThumb';
import { Chip, IconBtn, T, tap } from './ui';

export type Filter = Group | 'All';

export const inGroup = (f: Filter) => (f === 'All' ? TEMPLATES : TEMPLATES.filter((t) => t.group === f));

export function GroupChips({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} style={{ flexGrow: 0, flexShrink: 0 }}>
      {(['All', ...GROUPS] as Filter[]).map((g) => <Chip key={g} label={`${g} ${inGroup(g).length}`} active={g === value} onPress={() => onChange(g)} />)}
    </ScrollView>
  );
}

export function TemplateCell({ tpl, color, on, onPress, showSize }: { tpl: TemplateDef; color: string; on: boolean; onPress: () => void; showSize?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${tpl.name}, ${SIZES[tpl.size].label}`}
      accessibilityState={{ selected: on }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={{ alignItems: 'center', width: 84 }}
    >
      <View style={[styles.thumb, on && styles.on]}>
        <TemplateThumb tpl={tpl} color={resolveColor(tpl, color)} />
        {on ? <View style={[styles.mark, { backgroundColor: colors.accent }]}><Ionicons name="checkmark" size={12} color="#fff" /></View>
          : tpl.premium ? <View style={[styles.mark, { backgroundColor: colors.goldSoft }]}><Ionicons name="diamond" size={9} color={colors.warn} /></View> : null}
      </View>
      <T numberOfLines={1} style={{ fontSize: 11.5, marginTop: 5, fontFamily: on ? fonts.semibold : fonts.medium, color: on ? colors.text : colors.textMuted }}>{tpl.name}</T>
      {showSize ? <T numberOfLines={1} style={{ fontSize: 10.5, color: colors.textFaint }}>{SIZES[tpl.size].label}</T> : null}
    </Pressable>
  );
}

/** Every design on one page. */
export function TemplateGallery(p: { visible: boolean; onClose: () => void; value: string; color: string; onPick: (t: TemplateDef) => void }) {
  return (
    <Modal visible={p.visible} animationType="slide" onRequestClose={p.onClose}>
      <SafeAreaProvider>
        <Gallery {...p} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Gallery({ onClose, value, color, onPick }: Parameters<typeof TemplateGallery>[0]) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('All');
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top + 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 }}>
        <T v="h2" style={{ flex: 1 }}>All bill designs</T>
        <IconBtn name="close" size={20} onPress={onClose} />
      </View>
      <GroupChips value={filter} onChange={setFilter} />
      <FlatList
        data={inGroup(filter)}
        keyExtractor={(t) => t.id}
        numColumns={4}
        columnWrapperStyle={{ justifyContent: 'flex-start', gap: 6 }}
        contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 24, rowGap: 16, alignSelf: 'center' }}
        renderItem={({ item }) => <TemplateCell tpl={item} color={color} on={item.id === value} showSize onPress={() => onPick(item)} />}
      />
    </View>
  );
}

const styles = themedStyles(() => ({
  thumb: { width: 80, height: 98, borderRadius: 8, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.sunken, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  on: { borderColor: colors.accent, backgroundColor: colors.tintSoft },
  mark: { position: 'absolute', top: 4, right: 4, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
}));
