import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Image, Pressable, useWindowDimensions, View } from 'react-native';
import { CardView } from '@/components/CardView';
import { Swatch } from '@/components/ColourPicker';
import { LogoPalette, type LogoResult } from '@/components/LogoPalette';
import { SignaturePad } from '@/components/SignaturePad';
import { Avatar, Button, Card, Field, ListRow, Row, Screen, Segmented, T, success } from '@/components/ui';
import { getBusiness, updateBusiness } from '@/db/repo';
import type { Business } from '@/db/types';
import { themedStyles, useTheme } from '@/lib/appTheme';
import { colors, radius } from '@/lib/theme';
import { getTemplate, TEMPLATES } from '@/templates';
import { CARD_TEMPLATES, cardOptions, getCard } from '@/templates/cards';
import { logoColors, orderForPrint } from '@/templates/color';

type Tab = 'basic' | 'tax' | 'bank' | 'sign';

export default function BusinessProfile() {
  useTheme();
  const db = useSQLiteContext();
  const [b, setB] = useState<Business | null>(null);
  const [tab, setTab] = useState<Tab>('basic');
  const [saving, setSaving] = useState(false);
  const [drawing, setDrawing] = useState(false);

  const [reading, setReading] = useState<'new' | 'old' | null>(null);
  const width = Math.min(useWindowDimensions().width - 32, 420);

  // Designs are changed on their own screens; bring those back without losing what is being typed here.
  useFocusEffect(
    useCallback(() => {
      getBusiness(db).then((x) => {
        if (x.logo && !x.logo_colors) setReading((r) => r ?? 'old');
        setB((cur) => (cur ? { ...cur, template: x.template, color: x.color, bill_design: x.bill_design, card_design: x.card_design } : x));
      });
    }, [db]),
  );
  const card = useMemo(() => (b ? cardOptions(b) : null), [b]);
  if (!b || !card) return <Screen><View /></Screen>;
  const set = (k: keyof Business) => (v: string) => setB({ ...b, [k]: v });

  const pickLogo = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    const a = res.assets[0];
    const logo = `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}`;
    setReading('new');
    setB({ ...b, logo });
  };

  /** The logo leads: its colours become the colours of new bills and of the visiting card. */
  const onLogoRead = async ({ colors: read, logo }: LogoResult) => {
    const found = orderForPrint(read);
    const isNew = reading === 'new';
    setReading(null);
    const patch = {
      logo: logo || b.logo,
      logo_colors: found.join(','),
      // A logo that was already there keeps the colours the shop has been using.
      ...(isNew && found.length ? { color: found.slice(0, 2).join('|'), card_design: JSON.stringify({ ...card, color: '' }) } : {}),
    };
    setB((cur) => (cur ? { ...cur, ...patch } : cur));
    await updateBusiness(db, patch);
  };

  const removeLogo = async () => {
    setB({ ...b, logo: '', logo_colors: '' });
    await updateBusiness(db, { logo: '', logo_colors: '' });
  };

  /** Design screens read the saved profile, so save what is typed before opening one. */
  const open = async (path: '/card' | '/invoice/preview') => {
    const { id, ...rest } = b;
    if (b.name.trim()) await updateBusiness(db, rest);
    router.push(path);
  };

  const fields = [b.name, b.phone, b.email, b.address, b.state, b.pincode, b.gstin, b.logo, b.signature, b.bank_name, b.account_no, b.upi];
  const pct = Math.round((fields.filter(Boolean).length / fields.length) * 100);
  const save = async () => {
    if (!b.name.trim()) return Alert.alert('Business name', 'Your business needs a name.');
    setSaving(true);
    const { id, ...rest } = b;
    await updateBusiness(db, rest);
    success();
    router.back();
  };

  const found = logoColors(b.logo_colors);
  /** Puts the tapped logo colour first; the strongest other one becomes the second colour. */
  const setMain = (c: string) => {
    const logo_colors = [c, ...found.filter((x) => x !== c)].join(',');
    setB({ ...b, logo_colors, color: logo_colors.split(',').slice(0, 2).join('|') });
  };

  return (
    <Screen scrollEnabled={!drawing} footer={<Button title="Save profile" icon="checkmark" onPress={save} loading={saving} style={{ flex: 1 }} />}>
      {/* iOS full-screen swipe-back would steal left-to-right signature strokes. */}
      <Stack.Screen options={{ gestureEnabled: tab !== 'sign', fullScreenGestureEnabled: tab !== 'sign' }} />
      {reading && b.logo ? <LogoPalette logo={b.logo} onDone={onLogoRead} /> : null}

      <Card>
        <Row gap={14}>
          <Pressable accessibilityRole="button" accessibilityLabel={b.logo ? 'Change logo' : 'Add logo'} onPress={pickLogo} style={styles.logo}>
            {b.logo ? <Image source={{ uri: b.logo }} style={{ width: 60, height: 60 }} resizeMode="contain" /> : <Avatar name={b.name} size={60} />}
          </Pressable>
          <View style={{ flex: 1 }}>
            <T v="h3">{b.logo ? 'Your logo' : 'Add your logo'}</T>
            <T v="small">{b.logo ? (found.length ? (b.color.startsWith(found[0]) ? 'Bills and card use these colours.' : 'Tap a colour to use it on bills and card.') : 'Shown on your bills and card.') : 'Bills and visiting card will take its colours.'}</T>
            {found.length ? <Row gap={2} style={{ marginTop: 4, marginLeft: -4 }}>{found.map((c) => <Swatch key={c} color={c} size={18} on={b.color.startsWith(c)} onPress={() => setMain(c)} />)}</Row> : null}
          </View>
        </Row>
        <Row gap={8} style={{ marginTop: 12 }}>
          <Button kind="ghost" title={b.logo ? 'Change logo' : 'Upload logo'} icon="image-outline" onPress={pickLogo} style={{ flex: 1 }} />
          {b.logo ? <Button kind="ghost" title="Remove" onPress={removeLogo} /> : null}
        </Row>
      </Card>

      <Pressable accessibilityRole="button" accessibilityLabel="Edit visiting card" onPress={() => open('/card')} style={{ marginTop: 14, alignItems: 'center' }}>
        <CardView biz={b} options={card} width={getCard(card.template).vertical ? width * 0.5 : width} />
      </Pressable>
      <Card style={{ padding: 6, marginTop: 12 }}>
        <ListRow icon="id-card-outline" title="Visiting card" subtitle={`${getCard(card.template).name} · ${CARD_TEMPLATES.length} designs to choose from`} onPress={() => open('/card')} />
        <ListRow icon="receipt-outline" title="Bill design" subtitle={`${getTemplate(b.template).name} · ${TEMPLATES.length} designs, A4 to receipt roll`} onPress={() => open('/invoice/preview')} />
      </Card>
      <T v="small" style={{ marginTop: 14, fontSize: 12.5, color: colors.text }}>Profile {pct}% complete.</T>
      <View style={styles.bar}><View style={[styles.barFill, { width: `${pct}%` }]} /></View>

      <View style={{ marginVertical: 16 }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'basic', label: 'Basic' },
            { value: 'tax', label: 'GST' },
            { value: 'bank', label: 'Bank' },
            { value: 'sign', label: 'Sign' },
          ]}
        />
      </View>

      {tab === 'basic' ? (
        <>
          <Field label="Business name" value={b.name} onChangeText={set('name')} />
          <Field label="Tagline" value={b.tagline} onChangeText={set('tagline')} placeholder="e.g. Fine jewellery since 1998" />
          <Row gap={10}>
            <Field label="Phone" value={b.phone} onChangeText={set('phone')} keyboardType="phone-pad" containerStyle={{ flex: 1 }} />
            <Field label="Phone 2" value={b.phone2} onChangeText={set('phone2')} keyboardType="phone-pad" containerStyle={{ flex: 1 }} />
          </Row>
          <Field label="Email" value={b.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Address" value={b.address} onChangeText={set('address')} multiline />
          <Row gap={10}>
            <Field label="State" value={b.state} onChangeText={set('state')} containerStyle={{ flex: 1.4 }} />
            <Field label="Pincode" value={b.pincode} onChangeText={set('pincode')} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
          </Row>
        </>
      ) : null}

      {tab === 'tax' ? (
        <>
          <Field label="GSTIN" value={b.gstin} onChangeText={(v) => setB({ ...b, gstin: v.toUpperCase() })} autoCapitalize="characters" hint="With a GSTIN, sale invoices are titled “Tax Invoice”." />
          <Field label="Currency symbol" value={b.currency} onChangeText={set('currency')} />
          <Field label="Default terms & conditions" value={b.terms} onChangeText={set('terms')} multiline />
        </>
      ) : null}

      {tab === 'bank' ? (
        <>
          <Field label="Bank name" value={b.bank_name} onChangeText={set('bank_name')} />
          <Field label="Account holder" value={b.account_name} onChangeText={set('account_name')} />
          <Field label="Account number" value={b.account_no} onChangeText={set('account_no')} keyboardType="number-pad" />
          <Field label="IFSC" value={b.ifsc} onChangeText={(v) => setB({ ...b, ifsc: v.toUpperCase() })} autoCapitalize="characters" />
          <Field label="UPI ID" value={b.upi} onChangeText={set('upi')} autoCapitalize="none" hint="Adds a scan-to-pay QR with the exact due amount on every unpaid invoice." />
        </>
      ) : null}

      {tab === 'sign' ? (
        <>
          <T v="small" style={{ marginBottom: 10 }}>Your signature appears above “Authorised Signatory” on every invoice.</T>
          <SignaturePad value={b.signature} onDrawing={setDrawing} onChange={(s) => setB((prev) => (prev ? { ...prev, signature: s } : prev))} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = themedStyles(() => ({
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.paperSunk, marginTop: 8 },
  barFill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  logo: { width: 72, height: 72, borderRadius: radius.l, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
}));
