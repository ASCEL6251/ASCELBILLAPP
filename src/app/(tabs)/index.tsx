import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ActionPanel, ShortcutSheet } from '@/components/ActionPanel';
import { Glyph } from '@/components/Glyph';
import { AppHeader, BalanceCard, KpiCell, KpiRow, PillTabs, SectionTitle, TxnCard } from '@/components/kit';
import { KeyboardPane, useSearchMode } from '@/components/Keyboard';
import { ActionMenu, Empty, tap, type MenuAction } from '@/components/ui';
import { deleteInvoice, getBusiness, getInvoice, getPrefs, homePulse, listInvoices, listParties, setPref } from '@/db/repo';
import type { DocType, Invoice, PartyWithBalance } from '@/db/types';
import { themedStyles, useTheme } from '@/lib/appTheme';
import { DOCS, DOC_TYPES } from '@/lib/docs';
import { dateLabel, money, moneyShort } from '@/lib/format';
import { useData } from '@/lib/hooks';
import { printInvoice, sharePdf } from '@/lib/pdf';
import { SHORTCUT_PREF, SHORTCUTS, readShortcuts, type Shortcut } from '@/lib/shortcuts';
import { colors, fonts } from '@/lib/theme';

type Tab = 'txn' | 'party';
type PartySort = 'recent' | 'name' | 'amount';

const SHORT: Partial<Record<DocType, string>> = {
  sale: 'Sales',
  sale_return: 'Credit Notes',
  estimate: 'Estimates',
  sale_order: 'Sale Orders',
  delivery_challan: 'Challans',
  purchase: 'Purchases',
  purchase_return: 'Debit Notes',
  purchase_order: 'Purchase Orders',
};

export default function Home() {
  useTheme();
  const [tab, setTab] = useState<Tab>('txn');
  const [q, setQ] = useState('');
  const [pq, setPq] = useState('');
  const [type, setType] = useState<DocType | 'all'>('all');
  const [sort, setSort] = useState<PartySort>('recent');
  const [overdue, setOverdue] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [pins, setPins] = useState<string[] | null>(null);

  const { data, db, reload } = useData(
    async (db) => ({
      biz: await getBusiness(db),
      invoices: await listInvoices(db, { q, type, overdue }),
      parties: await listParties(db, ''),
      pulse: await homePulse(db),
      pins: readShortcuts((await getPrefs(db))[SHORTCUT_PREF]),
    }),
    [q, type, overdue],
  );
  const biz = data?.biz;
  const cur = biz?.currency ?? '₹';

  const pinned = pins ?? data?.pins ?? [];
  const savePins = (keys: string[]) => {
    setPins(keys);
    setPref(db, SHORTCUT_PREF, keys.join(',')).catch((e) => Alert.alert('Could not save shortcuts', String(e?.message ?? e)));
  };
  const pick = (t: DocType | 'all') => { setOverdue(false); setType(t); };

  const totals = useMemo(() => {
    let get = 0;
    let give = 0;
    for (const p of data?.parties ?? []) {
      if (p.balance > 0) get += p.balance;
      else give -= p.balance;
    }
    return { get, give };
  }, [data?.parties]);

  const parties = useMemo(() => {
    const needle = pq.trim().toLowerCase();
    const list = needle
      ? (data?.parties ?? []).filter((p) => p.name.toLowerCase().includes(needle) || (p.phone ?? '').includes(needle))
      : data?.parties ?? [];
    return sortParties(list, sort);
  }, [data?.parties, pq, sort]);

  const withFull = useCallback(
    async (inv: Invoice, fn: (full: NonNullable<Awaited<ReturnType<typeof getInvoice>>>) => Promise<void>) => {
      try {
        const full = await getInvoice(db, inv.id);
        if (full && biz) await fn(full);
      } catch (e: any) {
        if (!String(e?.message ?? e).toLowerCase().includes('cancel')) Alert.alert('Something went wrong', String(e?.message ?? e));
      }
    },
    [db, biz],
  );

  const [menu, setMenu] = useState<{ title: string; actions: MenuAction[] } | null>(null);
  const moreFor = (inv: Invoice) => {
    const actions: MenuAction[] = [
      { label: 'Open', icon: 'open-outline', run: () => router.push(`/invoice/${inv.id}`) },
      { label: 'Edit', icon: 'create-outline', run: () => router.push(`/invoice/new?id=${inv.id}`) },
      { label: 'Change design', icon: 'color-palette-outline', run: () => router.push(`/invoice/preview?id=${inv.id}`) },
      {
        label: 'Delete',
        icon: 'trash-outline',
        destructive: true,
        run: () =>
          Alert.alert(`Delete ${inv.number}?`, 'This removes the transaction permanently and restores stock. It cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: async () => { await deleteInvoice(db, inv.id); reload(); } },
          ]),
      },
    ];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...actions.map((a) => a.label), 'Cancel'], cancelButtonIndex: actions.length, destructiveButtonIndex: 3, title: `${DOCS[inv.type].label} #${inv.number}` },
        (i) => actions[i]?.run(),
      );
    } else {
      setMenu({ title: `${DOCS[inv.type].label} #${inv.number}`, actions });
    }
  };

  // Bill themes preview on the newest bill when there is one.
  const openShortcut = (x: Shortcut) =>
    router.push((x.key === 'themes' && data?.invoices[0] ? `/invoice/preview?id=${data.invoices[0].id}` : x.href) as any);

  const txnList = useRef<FlatList<Invoice>>(null);
  const partyList = useRef<FlatList<PartyWithBalance>>(null);
  const txnSearch = useSearchMode(q, txnList);
  const partySearch = useSearchMode(pq, partyList);

  const balance = (
    <BalanceCard
      get={totals.get}
      give={totals.give}
      currency={cur}
      onGet={() => { setSort('amount'); setTab('party'); }}
      onGive={() => { setSort('amount'); setTab('party'); }}
      footer={
        <KpiRow>
          <KpiCell label="Sold today" value={moneyShort(data?.pulse.soldToday ?? 0, cur)} hint={`${data?.pulse.billsToday ?? 0} ${data?.pulse.billsToday === 1 ? 'bill' : 'bills'}`} onPress={() => router.push('/report?tab=sale')} />
          <KpiCell
            label="Overdue"
            value={moneyShort(data?.pulse.overdue ?? 0, cur)}
            hint={`${data?.pulse.overdueCount ?? 0} to collect`}
            alert={!!data?.pulse.overdueCount}
            onPress={() => { setQ(''); setType('all'); setOverdue(true); setTab('txn'); }}
          />
          <KpiCell label="Low stock" value={String(data?.pulse.lowStock ?? 0)} hint={data?.pulse.lowStock === 1 ? 'item' : 'items'} alert={!!data?.pulse.lowStock} last onPress={() => router.push('/stock-summary?low=1')} />
        </KpiRow>
      }
    />
  );

  const txnHeader = (
    <View>
      {txnSearch.searching ? null : <>
      {balance}
      <ActionPanel
        primary={{ label: 'New Sale', onPress: () => router.push('/invoice/new?type=sale') }}
        links={pinned.flatMap((k) => SHORTCUTS.filter((x) => x.key === k)).map((x) => ({ icon: x.icon, label: x.label, tone: x.tone, onPress: () => openShortcut(x) }))}
        onEdit={() => setEditOpen(true)}
      />
      </>}
      <SearchRow value={q} onChange={setQ} field={txnSearch.field} placeholder="Search bills, parties or numbers" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <FilterChip label="All" on={type === 'all' && !overdue} onPress={() => pick('all')} />
        <FilterChip label="Overdue" on={overdue} onPress={() => { setType('all'); setOverdue(true); }} />
        {DOC_TYPES.map((t) => (
          <FilterChip key={t} label={SHORT[t] ?? DOCS[t].label} on={type === t} onPress={() => pick(t)} />
        ))}
      </ScrollView>
      <SectionTitle title={overdue ? 'Overdue bills' : type === 'all' ? 'Recent transactions' : SHORT[type] ?? DOCS[type].label} action={data ? `${data.invoices.length} total` : undefined} />
    </View>
  );

  const partyHeader = (
    <View>
      {partySearch.searching ? null : <>
      {balance}
      <ActionPanel
        primary={{ label: 'New Party', onPress: () => router.push('/party/new') }}
        links={[
          { icon: 'statement', label: 'Statement', onPress: () => router.push('/report?tab=party'), tone: colors.success },
          { icon: 'report', label: 'All Reports', onPress: () => router.push('/reports') },
          { icon: 'cash', label: 'Cash In-Hand', onPress: () => router.push('/cash'), tone: colors.success },
          { icon: 'sliders', label: 'Party Settings', onPress: () => router.push('/prefs?group=party'), tone: colors.warn },
        ]}
      />
      </>}
      <SearchRow value={pq} onChange={setPq} field={partySearch.field} placeholder="Search by name or phone" />
      <View style={[styles.chips, { flexDirection: 'row' }]}>
        <FilterChip label="Recent" on={sort === 'recent'} onPress={() => setSort('recent')} />
        <FilterChip label="Name A–Z" on={sort === 'name'} onPress={() => setSort('name')} />
        <FilterChip label="Highest balance" on={sort === 'amount'} onPress={() => setSort('amount')} />
      </View>
      <SectionTitle title="Parties" action={`${parties.length}`} />
    </View>
  );

  return (
    <KeyboardPane toEdge={false} style={{ backgroundColor: colors.canvas }}>
      <AppHeader biz={biz} />
      <PillTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'txn', label: 'Transactions' },
          { value: 'party', label: 'Parties' },
        ]}
      />
      {tab === 'txn' ? (
        <FlatList
          key="txn"
          ref={txnList}
          data={data?.invoices ?? []}
          keyExtractor={(i) => String(i.id)}
          ListHeaderComponent={txnHeader}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TxnCard
              inv={item}
              currency={cur}
              onPrint={() => withFull(item, (f) => printInvoice(biz!, f))}
              onShare={() => withFull(item, async (f) => { await sharePdf(biz!, f); })}
              onMore={() => moreFor(item)}
            />
          )}
          ListEmptyComponent={data ? (
            <Empty icon="receipt-outline" title={overdue && !q ? 'Nothing overdue' : q || type !== 'all' ? 'Nothing matches' : 'No transactions yet'} body={overdue && !q ? 'Every bill past its due date has been paid.' : q || type !== 'all' ? 'Try a different search or filter.' : 'Tap “New Sale” to create your first bill.'} />
          ) : undefined}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          windowSize={7}
          removeClippedSubviews
        />
      ) : (
        <FlatList
          key="party"
          ref={partyList}
          data={parties}
          keyExtractor={(p) => String(p.id)}
          ListHeaderComponent={partyHeader}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item, index }) => <PartyRow p={item} currency={cur} first={index === 0} last={index === parties.length - 1} />}
          ListEmptyComponent={data ? <Empty icon="people-outline" title={pq ? 'No party found' : 'No parties yet'} body="Add customers and suppliers to track what they owe." /> : undefined}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          windowSize={7}
        />
      )}

      <ActionMenu menu={menu} onClose={() => setMenu(null)} />
      <ShortcutSheet visible={editOpen} selected={pinned} onChange={savePins} onClose={() => setEditOpen(false)} />
    </KeyboardPane>
  );
}

function sortParties(list: PartyWithBalance[], sort: PartySort) {
  if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'amount') return [...list].sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  return list;
}

function FilterChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => { if (!on) { tap(); onPress(); } }}
      style={[styles.chip, on && styles.chipOn]}
    >
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

function SearchRow({ value, onChange, placeholder, field }: { value: string; onChange: (s: string) => void; placeholder: string; field: { onFocus: () => void; onBlur: () => void } }) {
  return (
    <View style={styles.search}>
      <Glyph name="search" size={19} />
      <TextInput
        {...field}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        style={styles.searchInput}
        returnKeyType="search"
        autoCorrect={false}
      />
      {value ? (
        <Pressable hitSlop={10} onPress={() => onChange('')}>
          <Ionicons name="close-circle" size={18} color={colors.textFaint} />
        </Pressable>
      ) : null}
    </View>
  );
}

const avatarTones = () => [colors.accent, colors.success, colors.warn, colors.violet, colors.danger, '#2B62B8'];

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

function PartyRow({ p, currency, first, last }: { p: PartyWithBalance; currency: string; first: boolean; last: boolean }) {
  const get = p.balance > 0.004;
  const give = p.balance < -0.004;
  const tone = avatarTones()[p.id % 6];
  return (
    <Pressable
      onPress={() => { tap(); router.push(`/party/${p.id}`); }}
      style={({ pressed }) => [
        styles.partyRow,
        first && { borderTopLeftRadius: 10, borderTopRightRadius: 10, marginTop: 10, borderTopWidth: 1 },
        last && { borderBottomLeftRadius: 10, borderBottomRightRadius: 10, borderBottomWidth: 1 },
        pressed && { backgroundColor: colors.canvas },
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: tone + '1A' }]}>
        <Text style={[styles.avatarText, { color: tone }]}>{initials(p.name)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.partyName} numberOfLines={1}>{p.name}</Text>
        <Text style={styles.partyDate}>
          {p.kind === 'supplier' ? 'Supplier' : 'Customer'} · {dateLabel(p.last_date ?? p.created_at.slice(0, 10))}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.partyAmt, get && { color: colors.success }, give && { color: colors.danger }]}>
          {money(Math.abs(p.balance), currency, 0)}
        </Text>
        <Text style={[styles.partyTag, get && { color: colors.success }, give && { color: colors.danger }]}>
          {get ? "You'll get" : give ? "You'll give" : 'Settled'}
        </Text>
      </View>
      {!last ? <View style={styles.partyHr} /> : null}
    </Pressable>
  );
}

const styles = themedStyles(() => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 42,
    marginHorizontal: 16,
    marginTop: 4,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.text, paddingVertical: 0 },
  chips: { paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  chip: { height: 32, paddingHorizontal: 11, borderRadius: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.tintSoft, borderColor: colors.accent },
  chipText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.textMuted },
  chipTextOn: { color: colors.accentText },
  partyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.line,
  },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.semibold, fontSize: 12.5 },
  partyName: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  partyDate: { fontFamily: fonts.body, fontSize: 12, color: colors.textFaint, marginTop: 2 },
  partyAmt: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  partyTag: { fontFamily: fonts.medium, fontSize: 11, color: colors.textFaint, marginTop: 2 },
  partyHr: { position: 'absolute', left: 64, right: 14, bottom: 0, height: 1, backgroundColor: colors.lineSubtle },
}));
