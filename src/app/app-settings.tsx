import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MenuGroup, MenuRow } from '@/components/kit';
import { useTheme } from '@/lib/appTheme';
import { colors } from '@/lib/theme';

const go = (h: string) => () => router.push(h as any);

export default function AppSettings() {
  const insets = useSafeAreaInsets();
  useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      <MenuGroup title="Settings">
        <MenuRow icon="companies" label="Business Profile" onPress={go('/business')} />
        <MenuRow icon="palette" label="App Colour" onPress={go('/app-colour')} />
        <MenuRow icon="receipt" tone={colors.success} label="Transaction" onPress={go('/prefs?group=txn')} />
        <MenuRow icon="print" label="Invoice Print & Themes" onPress={go('/settings')} />
        <MenuRow icon="users" tone={colors.warn} label="Party" onPress={go('/prefs?group=party')} />
        <MenuRow icon="items" label="Item" onPress={go('/prefs?group=item')} last />
      </MenuGroup>
    </ScrollView>
  );
}
