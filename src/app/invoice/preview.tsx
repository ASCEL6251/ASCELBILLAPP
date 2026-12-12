import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { ColourPicker } from '@/components/ColourPicker';
import { Glyph } from '@/components/Glyph';
import { ChoiceRow, FONT_CHOICES, ToggleRow } from '@/components/OptionRows';
import { GroupChips, inGroup, TemplateCell, TemplateGallery, type Filter } from '@/components/TemplateGallery';
import { Field, Segmented, success, tap } from '@/components/ui';
import { getBusiness, getInvoice, updateBusiness, updateInvoiceDesign } from '@/db/repo';
import type { Business, FullInvoice } from '@/db/types';
import { themedStyles, useTheme } from '@/lib/appTheme';
import { money } from '@/lib/format';
import { printInvoice, sharePdf, whatsappReminder } from '@/lib/pdf';
import { colors, fonts, shadow } from '@/lib/theme';
import { getTemplate, renderInvoiceHtml, SIZES, TEMPLATES, type TemplateDef } from '@/templates';
import { logoColors } from '@/templates/color';
import { billOptions, type BillOptions } from '@/templates/options';
import { sampleInvoice } from '@/templates/sample';

const VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1"/>';

/**
 * Pick, colour and edit a bill design on a live page.
 * With an invoice `id` it changes that bill; without one it shows a sample and sets the default for new bills.
 */
export default function Preview() {
  useTheme();
  const { id, fresh } = useLocalSearchParams<{ id?: string; fresh?: string }>();
  const sample = !id;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [saved, setSaved] = useState<Business | null>(null);
  const [opt, setOpt] = useState<BillOptions | null>(null);
  const [inv, setInv] = useState<FullInvoice | null>(null);
  const [tplId, setTplId] = useState('meridian');
  const [color, setColor] = useState('');
  const [asDefault, setAsDefault] = useState(sample);
  const [tab, setTab] = useState<'design' | 'colour' | 'edit'>('design');
  const [filter, setFilter] = useState<Filter>('All');
  const [gallery, setGallery] = useState(false);
  const [busy, setBusy] = useState<'share' | 'print' | null>(null);
  const list = useRef<FlatList<TemplateDef>>(null);

  useEffect(() => {
    (async () => {
      const b = await getBusiness(db);
      const i = id ? await getInvoice(db, Number(id)) : sampleInvoice(b.state);
      setSaved(b);
      setOpt(billOptions(b));
      setInv(i);
      setTplId(getTemplate(i?.template || b.template).id);
      setColor(i?.color || b.color);
    })();
  }, [db, id]);

  const tpl = getTemplate(tplId);
  const size = SIZES[tpl.size];
  // The page is drawn with the unsaved options, so every switch shows its effect at once.
  const biz = useMemo(() => (saved && opt ? { ...saved, bill_design: JSON.stringify(opt) } : null), [saved, opt]);
  const html = useMemo(() => {
    if (!biz || !inv) return '';
    return renderInvoiceHtml(biz, inv, tplId, color).replace(
      VIEWPORT,
      `<meta name="viewport" content="width=${size.px}, user-scalable=yes"/><style>html{background:#fff}${size.roll ? 'body{display:flex;justify-content:center;background:#f4f4f5}' : ''}</style>`,
    );
  }, [biz, inv, tplId, color, size]);

  const shown = inGroup(filter);
  const pick = (t: TemplateDef) => {
    setTplId(t.id);
    setGallery(false);
  };
  const pickFromGallery = (t: TemplateDef) => {
    pick(t);
    setFilter('All');
    const i = TEMPLATES.indexOf(t);
    setTimeout(() => list.current?.scrollToOffset({ offset: Math.max(0, i * CELL - 100), animated: false }), 50);
  };
  const set = (patch: Partial<BillOptions>) => setOpt((o) => (o ? { ...o, ...patch } : o));

  const persist = async () => {
    if (!inv || !biz) return;
    if (!sample) await updateInvoiceDesign(db, inv.id, tplId, color);
    await updateBusiness(db, { bill_design: biz.bill_design, ...(asDefault ? { template: tplId, color } : {}) });
  };

  const close = () => (fresh ? router.replace(`/invoice/${id}`) : router.back());

  const done = async () => {
    await persist();
    success();
    close();
  };

  const share = async () => {
    if (!biz || !inv) return;
    setBusy('share');
    try {
      await persist();
      await sharePdf(biz, inv, tplId, color);
    } catch (e: any) {
      Alert.alert('Could not create PDF', String(e?.message ?? e));
    } finally {
      setBusy(null);
    }
  };

  const print = async () => {
    if (!biz || !inv) return;
    setBusy('print');
    try {
      await printInvoice(biz, inv, tplId, color);
    } catch {
      /* user cancelled */
    } finally {
      setBusy(null);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <StatusBar style="dark" />
      {/* top bar */}
      <View style={[styles.top, { paddingTop: insets.top + 6 }]}>
        <Pressable accessibilityLabel="Close" hitSlop={8} onPress={close} style={styles.roundBtn}>
          <Ionicons name="close" size={20} color={colors.icon} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text style={styles.title}>{sample ? 'Bill designs' : 'Choose a design'}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {sample ? 'Shown with a sample bill' : inv ? `#${inv.number} · ${inv.party_name || 'Cash sale'} · ${biz ? money(inv.total, biz.currency) : ''}` : ' '}
          </Text>
        </View>
        <Pressable onPress={done} style={({ pressed }) => [styles.doneBtn, pressed && { opacity: 0.85 }]}>
          <Text style={styles.doneText}>{sample ? 'Use this' : 'Done'}</Text>
        </Pressable>
      </View>

      {/* live page */}
      <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 4 }}>
        <View style={styles.frame}>
          {html ? (
            <WebView
              key={tpl.size}
              originWhitelist={['*']}
              source={{ html }}
              style={{ flex: 1, backgroundColor: '#fff' }}
              scalesPageToFit
              showsVerticalScrollIndicator={false}
              startInLoadingState
              renderLoading={() => <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.accent} />}
            />
          ) : (
            <ActivityIndicator style={{ flex: 1 }} color={colors.accent} />
          )}
        </View>
      </View>

      {/* design panel */}
      <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.panelHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.panelTitle} numberOfLines={1}>{tpl.name}</Text>
            <Text style={styles.blurb} numberOfLines={1}>{tpl.blurb}</Text>
          </View>
          <View style={styles.badge}><Text style={styles.badgeText}>{size.label}</Text></View>
          {tpl.premium ? (
            <View style={[styles.badge, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="diamond" size={10} color={colors.warn} />
              <Text style={[styles.badgeText, { color: colors.warn }]}>Premium</Text>
            </View>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 16, marginVertical: 10 }}>
          <Segmented value={tab} onChange={setTab} options={[{ value: 'design', label: 'Design' }, { value: 'colour', label: 'Colour' }, { value: 'edit', label: 'Edit' }]} />
        </View>

        <View style={{ height: 176 }}>
          {tab === 'design' ? (
            <>
              <GroupChips value={filter} onChange={(f) => { setFilter(f); list.current?.scrollToOffset({ offset: 0, animated: false }); }} />
              <FlatList
                ref={list}
                horizontal
                data={shown}
                keyExtractor={(t) => t.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, gap: 8 }}
                getItemLayout={(_, index) => ({ length: CELL, offset: 16 + CELL * index, index })}
                renderItem={({ item }) => <TemplateCell tpl={item} color={color} on={item.id === tplId} onPress={() => pick(item)} />}
              />
            </>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12 }}>
              {tab === 'colour' ? (
                size.roll ? <Text style={styles.blurb}>Receipt printers print in black only, so rolls have no colour choice.</Text>
                  : <ColourPicker value={color} onChange={setColor} logo={logoColors(biz?.logo_colors)} palette={tpl.palettes} />
              ) : opt ? (
                <>
                  <Text style={[styles.blurb, { marginBottom: 10 }]}>These choices apply to all your bills.</Text>
                  <ChoiceRow label="Lettering" options={FONT_CHOICES} value={opt.font} onChange={(font) => set({ font })} />
                  <Field label="Bill title" placeholder={biz?.gstin ? 'Tax Invoice' : 'Invoice'} value={opt.title} maxLength={24} onChangeText={(title) => set({ title })} />
                  <ToggleRow label="Logo" value={opt.logo} onChange={(logo) => set({ logo })} />
                  {opt.logo ? <ChoiceRow label="Logo size" options={[['s', 'Small'], ['m', 'Medium'], ['l', 'Large']] as const} value={opt.logoSize} onChange={(logoSize) => set({ logoSize })} /> : null}
                  <ToggleRow label="HSN/SAC codes" value={opt.hsn} onChange={(hsn) => set({ hsn })} />
                  <ToggleRow label="Tax summary" value={opt.tax} onChange={(tax) => set({ tax })} />
                  <ToggleRow label="Bank details" value={opt.bank} onChange={(bank) => set({ bank })} />
                  <ToggleRow label="UPI QR code" value={opt.qr} onChange={(qr) => set({ qr })} />
                  <ToggleRow label="Signature" value={opt.signature} onChange={(signature) => set({ signature })} />
                  <ToggleRow label="Terms" value={opt.terms} onChange={(terms) => set({ terms })} />
                </>
              ) : null}
            </ScrollView>
          )}
        </View>

        {sample ? null : (
          <View style={{ paddingHorizontal: 20 }}>
            <ToggleRow label="Use this design for all new bills" value={asDefault} onChange={setAsDefault} />
          </View>
        )}

        <View style={styles.actions}>
          <Pressable accessibilityLabel="See all designs" style={({ pressed }) => [styles.iconAction, pressed && { opacity: 0.7 }]} onPress={() => { tap(); setGallery(true); }}>
            <Ionicons name="grid-outline" size={20} color={colors.text} />
          </Pressable>
          {sample ? null : (
            <Pressable accessibilityLabel="Send on WhatsApp" style={({ pressed }) => [styles.iconAction, pressed && { opacity: 0.7 }]} onPress={() => biz && inv && whatsappReminder(biz, inv)}>
              <Glyph name="whatsapp" size={22} accent={colors.success} />
            </Pressable>
          )}
          <Pressable accessibilityLabel="Print" style={({ pressed }) => [styles.iconAction, pressed && { opacity: 0.7 }]} onPress={print} disabled={busy === 'print'}>
            {busy === 'print' ? <ActivityIndicator color={colors.accent} /> : <Glyph name="print" size={22} />}
          </Pressable>
          <Pressable style={({ pressed }) => [styles.primary, pressed && { opacity: 0.9 }]} onPress={share} disabled={busy === 'share'}>
            {busy === 'share' ? <ActivityIndicator color="#fff" /> : <Glyph name="share" size={20} color="#fff" accent="rgba(255,255,255,0.35)" />}
            <Text style={styles.primaryText}>{sample ? 'Share sample' : 'Share PDF'}</Text>
          </Pressable>
        </View>
      </View>
      <TemplateGallery visible={gallery} onClose={() => setGallery(false)} value={tplId} color={color} onPick={pickFromGallery} />
    </KeyboardAvoidingView>
  );
}

/** Width of one design in the strip, gap included. */
const CELL = 92;

const styles = themedStyles(() => ({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 },
  roundBtn: { width: 40, height: 40, borderRadius: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink, letterSpacing: -0.2 },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  doneBtn: { height: 40, paddingHorizontal: 18, borderRadius: 8, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontFamily: fonts.semibold, fontSize: 14, color: '#fff' },
  frame: { flex: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, ...shadow.card },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.tintSoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.ink },
  panel: { backgroundColor: colors.card, borderTopLeftRadius: 10, borderTopRightRadius: 10, marginTop: 12, paddingTop: 16, ...shadow.card },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20 },
  panelTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  blurb: { fontFamily: fonts.body, fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 10 },
  iconAction: { width: 50, height: 50, borderRadius: 10, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  primary: { flex: 1, height: 50, borderRadius: 10, backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontFamily: fonts.semibold, fontSize: 15, color: '#fff' },
}));
