import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, PixelRatio, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type Svg from 'react-native-svg';
import { CardView } from '@/components/CardView';
import { ColourPicker } from '@/components/ColourPicker';
import { ChoiceRow, FONT_CHOICES, ToggleRow } from '@/components/OptionRows';
import { KeyboardPane } from '@/components/Keyboard';
import { Button, Chip, Field, ListRow, Row, Screen, Segmented, Sheet, success, T, tap } from '@/components/ui';
import { getBusiness, updateBusiness } from '@/db/repo';
import type { Business } from '@/db/types';
import { themedStyles, useTheme } from '@/lib/appTheme';
import { savePdf } from '@/lib/pdf';
import { colors, fonts, radius } from '@/lib/theme';
import { CARD_GROUPS, CARD_TEMPLATES, cardColor, cardOptions, cardPdf, cardSheet, getCard, type CardOptions } from '@/templates/cards';
import { logoColors } from '@/templates/color';

const PALETTE = ['#1D2D3D|#E0A030', '#4A7099|#B9D3EA', '#0B5E5A|#E07A5F', '#5B3FA8|#F2A65A', '#B3262E|#2B2B2E', '#2F6F5E|#C9D26B', '#7A1E2C|#C8A45D'];
const QR = [['contact', 'Save contact'], ['upi', 'UPI payment'], ['none', 'No QR']] as const;

/** Longest side of the shared picture in pixels, sharp enough for WhatsApp. */
const PICTURE = 1600;

export default function VisitingCard() {
  useTheme();
  const db = useSQLiteContext();
  const [biz, setBiz] = useState<Business | null>(null);
  const [o, setO] = useState<CardOptions | null>(null);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [tab, setTab] = useState<'design' | 'colour' | 'edit'>('design');
  const [group, setGroup] = useState<(typeof CARD_GROUPS)[number] | 'All'>('All');
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);
  const svg = useRef<Svg>(null);
  const screen = Math.min(useWindowDimensions().width, 480);

  useEffect(() => {
    getBusiness(db).then((b) => {
      setBiz(b);
      setO(cardOptions(b));
    });
  }, [db]);
  if (!biz || !o) return <Screen><ActivityIndicator color={colors.accent} /></Screen>;

  const set = (patch: Partial<CardOptions>) => setO({ ...o, ...patch });
  const def = getCard(o.template);
  const store = () => updateBusiness(db, { card_design: JSON.stringify(o) });

  const save = async () => {
    await store();
    success();
    router.back();
  };

  const picture = () =>
    new Promise<string>((resolve, reject) => {
      if (!svg.current) return reject(new Error('The card is not ready yet.'));
      svg.current.toDataURL((base64) => {
        const file = new File(Paths.cache, `Visiting_card_${side}.png`);
        if (file.exists) file.delete();
        file.create();
        Promise.resolve(file.write(base64.replace(/\s/g, ''), { encoding: 'base64' })).then(() => resolve(file.uri), reject);
      });
    });

  const share = async (kind: 'picture' | 'pdf' | 'sheet') => {
    setBusy(true);
    try {
      await store();
      let uri: string;
      if (kind === 'picture') uri = await picture();
      else {
        const doc = kind === 'pdf' ? cardPdf(biz, o) : cardSheet(biz, o);
        uri = await savePdf(doc.html, kind === 'pdf' ? `Visiting_card_${biz.name}` : `Visiting_card_sheet_${biz.name}`, doc.size);
      }
      setSharing(false);
      // iOS cannot open the share sheet while ours is still sliding away.
      await new Promise((r) => setTimeout(r, 450));
      await Sharing.shareAsync(uri, kind === 'picture' ? { mimeType: 'image/png', UTI: 'public.png' } : { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    } catch (e: any) {
      Alert.alert('Could not make the card', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const shown = CARD_TEMPLATES.filter((c) => group === 'All' || c.group === group);
  const cell = (screen - 32 - 12) / 2;
  const missing = [!biz.phone && 'phone', !biz.address && 'address', !biz.logo && 'logo'].filter(Boolean).join(', ');

  return (
    <KeyboardPane style={{ backgroundColor: colors.canvas }}>
      {(typing) => (<>
      {/* The card stays in view while designs, colours and details are changed below it, smaller while typing. */}
      <View style={[styles.stage, typing && { paddingVertical: 8 }]}>
        <CardView biz={biz} options={o} side={side} width={(def.vertical ? 138 : Math.min(screen - 48, 360)) * (typing ? 0.45 : 1)} />
        {typing ? null : (
        <Row gap={8} style={{ marginTop: 12 }}>
          <Chip label="Front" active={side === 'front'} onPress={() => setSide('front')} />
          <Chip label="Back" active={side === 'back'} onPress={() => setSide('back')} />
        </Row>
        )}
      </View>
      {typing ? null : (
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Segmented value={tab} onChange={setTab} options={[{ value: 'design', label: 'Design' }, { value: 'colour', label: 'Colour' }, { value: 'edit', label: 'Edit' }]} />
      </View>
      )}
      <Screen
        footer={typing ? undefined :
          <Row gap={10} style={{ flex: 1 }}>
            <Button kind="ghost" title="Share" icon="share-outline" onPress={() => setSharing(true)} style={{ flex: 1 }} />
            <Button title="Save card" icon="checkmark" onPress={save} style={{ flex: 1.4 }} />
          </Row>
        }
      >
        {tab === 'design' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginBottom: 14 }}>
              {(['All', ...CARD_GROUPS] as const).map((g) => <Chip key={g} label={g} active={g === group} onPress={() => setGroup(g)} />)}
            </ScrollView>
            <View style={styles.grid}>
              {shown.map((c) => {
                const on = c.id === def.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${c.name} card`}
                    accessibilityState={{ selected: on }}
                    onPress={() => { tap(); set({ template: c.id }); }}
                    style={{ width: cell }}
                  >
                    <View style={[styles.cell, c.vertical && { height: cell * 0.9 }, on && { borderColor: colors.accent, backgroundColor: colors.tintSoft }]}>
                      <CardView biz={biz} options={{ ...o, template: c.id }} width={c.vertical ? cell * 0.48 : cell - 14} />
                    </View>
                    <T style={{ fontSize: 12.5, marginTop: 5, fontFamily: on ? fonts.semibold : fonts.medium, color: on ? colors.text : colors.textMuted }}>{c.name}</T>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {tab === 'colour' ? <ColourPicker value={cardColor(biz, o)} onChange={(color) => set({ color })} logo={logoColors(biz.logo_colors)} palette={PALETTE} /> : null}

        {tab === 'edit' ? (
          <>
            {missing ? (
              <Pressable onPress={() => router.push('/business')} style={styles.note}>
                <T v="small" style={{ color: colors.accentText }}>{`Not filled in yet: ${missing}. Add it in Business profile.`}</T>
              </Pressable>
            ) : null}
            <Row gap={10}>
              <Field label="Name on card" placeholder="Owner or staff" value={o.person} onChangeText={(person) => set({ person })} containerStyle={{ flex: 1 }} />
              <Field label="Role" placeholder="Proprietor" value={o.role} onChangeText={(role) => set({ role })} containerStyle={{ flex: 1 }} />
            </Row>
            <Field label="Website" placeholder="www.yourshop.in" autoCapitalize="none" keyboardType="url" value={o.website} onChangeText={(website) => set({ website })} />
            <ChoiceRow label="QR code" options={QR} value={o.qr} onChange={(qr) => set({ qr })} />
            {o.qr === 'upi' && !biz.upi ? <T v="small" style={{ color: colors.warn, marginBottom: 12 }}>Add your UPI ID in Business profile to show this code.</T> : null}
            <ChoiceRow label="Lettering" options={FONT_CHOICES} value={o.font} onChange={(font) => set({ font })} />
            <ToggleRow label="Logo" value={o.logo} onChange={(logo) => set({ logo })} />
            <ToggleRow label="Tagline" value={o.tagline} onChange={(tagline) => set({ tagline })} />
            <ToggleRow label="Phone" value={o.phone} onChange={(phone) => set({ phone })} />
            <ToggleRow label="Email" value={o.email} onChange={(email) => set({ email })} />
            <ToggleRow label="Address" value={o.address} onChange={(address) => set({ address })} />
            <ToggleRow label="GSTIN" value={o.gstin} onChange={(gstin) => set({ gstin })} />
          </>
        ) : null}
      </Screen>

      {/* The shared picture is taken from this full-size copy, kept out of sight. */}
      {sharing ? (
        <View style={styles.hidden} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <CardView biz={biz} options={o} side={side} svgRef={svg} bare width={(def.vertical ? PICTURE * 0.6 : PICTURE) / PixelRatio.get()} />
        </View>
      ) : null}
      <Sheet visible={sharing} onClose={() => setSharing(false)} title="Share visiting card">
        {busy ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 40 }} /> : (
          <>
            <ListRow icon="image-outline" title="Picture" subtitle={`The ${side} side, for WhatsApp`} onPress={() => share('picture')} />
            <ListRow icon="document-outline" title="PDF for the print shop" subtitle="Front and back at real card size" onPress={() => share('pdf')} />
            <ListRow icon="grid-outline" title="Print at home" subtitle="10 cards on an A4 sheet with cutting marks" onPress={() => share('sheet')} />
          </>
        )}
      </Sheet>
      </>)}
    </KeyboardPane>
  );
}

const styles = themedStyles(() => ({
  hidden: { position: 'absolute', left: -5000, top: 0 },
  stage: { alignItems: 'center', paddingVertical: 14, backgroundColor: colors.sunken, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { alignItems: 'center', justifyContent: 'center', padding: 6, borderRadius: radius.l, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card },
  note: { backgroundColor: colors.tintSoft, borderRadius: radius.m, padding: 10, marginBottom: 14 },
}));
