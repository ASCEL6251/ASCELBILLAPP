import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { TemplateThumb } from '@/components/TemplateThumb';
import { Badge, Button, Card, Field, ListRow, Screen, Section, T, success } from '@/components/ui';
import { getBusiness, updateBusiness } from '@/db/repo';
import type { Business } from '@/db/types';
import { themedStyles, useTheme } from '@/lib/appTheme';
import { colors, radius } from '@/lib/theme';
import { getTemplate, resolveColor, SIZES, TEMPLATES } from '@/templates';

export default function Settings() {
  useTheme();
  const db = useSQLiteContext();
  const [b, setB] = useState<Business | null>(null);

  // Comes back here after a design is picked; keep a prefix that is still being typed.
  useFocusEffect(
    useCallback(() => {
      getBusiness(db).then((x) => setB((cur) => (cur ? { ...x, invoice_prefix: cur.invoice_prefix } : x)));
    }, [db]),
  );
  if (!b) return <Screen><View /></Screen>;

  const tpl = getTemplate(b.template);

  const save = async () => {
    await updateBusiness(db, { invoice_prefix: b.invoice_prefix });
    success();
    router.back();
  };

  return (
    <Screen footer={<Button title="Save settings" icon="checkmark" onPress={save} style={{ flex: 1 }} />}>
      <T v="eyebrow" style={{ marginBottom: 10 }}>Design for new bills</T>
      <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <View style={styles.thumb}><TemplateThumb tpl={tpl} color={resolveColor(tpl, b.color)} /></View>
        <View style={{ flex: 1 }}>
          <T v="h3">{tpl.name}</T>
          <T v="small">{tpl.blurb}</T>
          <View style={{ marginTop: 8 }}><Badge label={SIZES[tpl.size].label} tone="accent" /></View>
        </View>
      </Card>
      <Button title={`See all ${TEMPLATES.length} designs`} icon="color-palette-outline" kind="ghost" onPress={() => router.push('/invoice/preview')} style={{ marginTop: 10 }} />

      <Section title="Numbering">
        <Field label="Sale invoice prefix" value={b.invoice_prefix} onChangeText={(v) => setB({ ...b, invoice_prefix: v })} autoCapitalize="characters" hint={`Next invoices look like ${b.invoice_prefix || ''}12`} />
      </Section>

      <Section title="Profile">
        <Card style={{ padding: 6 }}>
          <ListRow icon="business-outline" title="Business profile" subtitle="Logo, address, GSTIN, bank, signature" onPress={() => router.push('/business')} />
          <ListRow icon="id-card-outline" title="Visiting card" subtitle="Design, colours and print" onPress={() => router.push('/card')} />
        </Card>
      </Section>
    </Screen>
  );
}

const styles = themedStyles(() => ({
  thumb: { width: 84, height: 100, borderRadius: radius.m, backgroundColor: colors.sunken, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
}));
