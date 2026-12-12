import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { Stack } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getPrefs } from '@/db/repo';
import { migrate } from '@/db/schema';
import { applyTheme, THEME_PREF, useTheme } from '@/lib/appTheme';
import { colors, fonts } from '@/lib/theme';

/** Bring the database up to date, then set the saved app colour before the first screen draws. */
async function prepare(db: SQLiteDatabase) {
  await migrate(db);
  applyTheme((await getPrefs(db))[THEME_PREF]);
}

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.tint} />
    </View>
  );
}

export default function RootLayout() {
  useTheme();
  const [loaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  if (!loaded) return <Splash />;

  return (
    <SafeAreaProvider>
      <Suspense fallback={<Splash />}>
        <SQLiteProvider databaseName="ascelbill.db" onInit={prepare} useSuspense>
          <StatusBar style="dark" />
          <NavigationBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.card },
              headerShadowVisible: true,
              headerTintColor: colors.ink,
              headerTitleAlign: 'left',
              headerTitleStyle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
              headerBackButtonDisplayMode: 'minimal',
              contentStyle: { backgroundColor: colors.canvas },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="invoice/new" options={{ title: 'New Invoice' }} />
            <Stack.Screen name="invoice/[id]" options={{ title: '' }} />
            <Stack.Screen name="invoice/preview" options={{ title: 'Choose a design', presentation: 'fullScreenModal', headerShown: false }} />
            <Stack.Screen name="party/new" options={{ title: 'Party', presentation: 'modal' }} />
            <Stack.Screen name="party/[id]" options={{ title: 'Party Details' }} />
            <Stack.Screen name="item/new" options={{ title: 'Item', presentation: 'modal' }} />
            <Stack.Screen name="item/[id]" options={{ title: '' }} />
            <Stack.Screen name="payment" options={{ title: 'Record Payment', presentation: 'modal' }} />
            <Stack.Screen name="business" options={{ title: 'Business Profile' }} />
            <Stack.Screen name="card" options={{ title: 'Visiting Card' }} />
            <Stack.Screen name="reports" options={{ title: 'Reports' }} />
            <Stack.Screen name="report" options={{ title: 'Report' }} />
            <Stack.Screen name="expenses" options={{ title: 'Expense' }} />
            <Stack.Screen name="cash" options={{ title: 'Cash In-Hand' }} />
            <Stack.Screen name="feature" options={{ title: '' }} />
            <Stack.Screen name="stock-summary" options={{ title: 'Stock Summary' }} />
            <Stack.Screen name="prefs" options={{ title: 'Settings' }} />
            <Stack.Screen name="export-items" options={{ title: 'Export Items' }} />
            <Stack.Screen name="import-items" options={{ title: 'Import Items' }} />
            <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
            <Stack.Screen name="app-settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="app-colour" options={{ title: 'App Colour' }} />
            <Stack.Screen name="settings" options={{ title: 'Invoice Settings' }} />
          </Stack>
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}
