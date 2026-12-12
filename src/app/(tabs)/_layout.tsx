import { Redirect, router, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddTxnSheet } from '@/components/AddTxnSheet';
import { Glyph, GlyphName } from '@/components/Glyph';
import { useKeyboardUp } from '@/components/Keyboard';
import { tap } from '@/components/ui';
import { getBusiness } from '@/db/repo';
import { themedStyles, useTheme } from '@/lib/appTheme';
import { useData } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

const TABS: Record<string, { label: string; icon: GlyphName }> = {
  index: { label: 'Home', icon: 'home' },
  dashboard: { label: 'Insights', icon: 'insights' },
  items: { label: 'Items', icon: 'items' },
  menu: { label: 'More', icon: 'more' },
};

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [addOpen, setAddOpen] = useState(false);
  const typing = useKeyboardUp();
  const current = state.routes[state.index]?.name;
  // Android lifts the bar on top of the keyboard, where it hides the list being searched.
  if (typing && !addOpen && Platform.OS === 'android') return null;
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom - (Platform.OS === 'ios' ? 10 : 0), 8) }]}>
      <View style={styles.bar}>
        {state.routes.map((r) => {
          const meta = TABS[r.name];
          if (!meta) return null;
          // Pro opens from More, so More stays lit while it is showing.
          const focused = current === r.name || (r.name === 'menu' && current === 'pro');
          return (
            <React.Fragment key={r.key}>
            {r.name === 'items' ? <CreateButton onPress={() => setAddOpen(true)} /> : null}
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={meta.label}
              accessibilityState={{ selected: focused }}
              style={styles.tab}
              onPress={() => {
                if (current === r.name) return;
                tap();
                navigateToTab(r.key);
              }}
            >
              <View style={[styles.iconPill, focused && { backgroundColor: colors.active }]}>
                <Glyph
                  name={meta.icon}
                  size={22}
                  color={focused ? colors.accentText : colors.textMuted}
                  accent={focused ? colors.tint : colors.lineStrong}
                  weight={focused ? 1.9 : 1.6}
                />
              </View>
              <Text style={[styles.label, focused && { color: colors.text, fontFamily: fonts.medium }]}>{meta.label}</Text>
            </Pressable>
            </React.Fragment>
          );
        })}
      </View>
      <AddTxnSheet visible={addOpen} onClose={() => setAddOpen(false)} />
    </View>
  );
}

/** Centre button: tap to choose what to create, hold to jump straight into a sale bill. */
function CreateButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.tab}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create new"
        accessibilityHint="Hold to start a sale bill"
        hitSlop={8}
        onPress={() => { tap(); onPress(); }}
        onLongPress={() => { tap(); router.push('/invoice/new?type=sale'); }}
        style={({ pressed }) => pressed && { transform: [{ scale: 0.94 }] }}
      >
        <View style={styles.create}>
          <Ionicons name="add" size={24} color="#fff" />
        </View>
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  useTheme();
  const { data: biz, loading } = useData(getBusiness);
  if (loading || !biz) return <View style={{ flex: 1, backgroundColor: colors.canvas }} />;
  if (!biz.onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="dashboard" />
      <Tabs.Screen name="items" />
      <Tabs.Screen name="menu" />
      <Tabs.Screen name="pro" />
    </Tabs>
  );
}

const styles = themedStyles(() => ({
  wrap: { backgroundColor: colors.canvas, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6 },
  bar: { flexDirection: 'row', paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  create: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  iconPill: { width: 46, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textMuted },
}));
