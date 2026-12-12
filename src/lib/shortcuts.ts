// Every action a user can pin to the Home screen. Pins are stored in prefs as a comma list of keys.
import type { GlyphName } from '@/components/Glyph';
import { colors } from './theme';

export interface Shortcut {
  key: string;
  icon: GlyphName;
  label: string;
  href: string;
  tone?: string;
}

export const SHORTCUTS: Shortcut[] = [
  { key: 'estimate', icon: 'quote', label: 'Estimate', href: '/invoice/new?type=estimate' },
  { key: 'purchase', icon: 'cart', label: 'Purchase', href: '/invoice/new?type=purchase', tone: colors.warn },
  { key: 'expense', icon: 'wallet', label: 'Expense', href: '/expenses?add=1', tone: colors.danger },
  { key: 'sale_report', icon: 'report', label: 'Sale Report', href: '/report?tab=sale', tone: colors.success },
  { key: 'sale_return', icon: 'returnIn', label: 'Sale Return', href: '/invoice/new?type=sale_return', tone: colors.success },
  { key: 'sale_order', icon: 'order', label: 'Sale Order', href: '/invoice/new?type=sale_order' },
  { key: 'challan', icon: 'truck', label: 'Challan', href: '/invoice/new?type=delivery_challan' },
  { key: 'purchase_return', icon: 'returnOut', label: 'Purchase Return', href: '/invoice/new?type=purchase_return', tone: colors.warn },
  { key: 'purchase_order', icon: 'order', label: 'Purchase Order', href: '/invoice/new?type=purchase_order', tone: colors.warn },
  { key: 'party', icon: 'userAdd', label: 'New Party', href: '/party/new' },
  { key: 'item', icon: 'items', label: 'New Item', href: '/item/new' },
  { key: 'cash', icon: 'cash', label: 'Cash In-Hand', href: '/cash', tone: colors.success },
  { key: 'statement', icon: 'statement', label: 'Party Statement', href: '/report?tab=party', tone: colors.success },
  { key: 'stock', icon: 'layers', label: 'Stock Summary', href: '/stock-summary', tone: colors.success },
  { key: 'themes', icon: 'palette', label: 'Bill Designs', href: '/invoice/preview', tone: colors.violet },
  { key: 'txn_settings', icon: 'sliders', label: 'Txn Settings', href: '/prefs?group=txn', tone: colors.warn },
];

export const SHORTCUT_PREF = 'home_shortcuts';
export const MAX_SHORTCUTS = 8;
const DEFAULT_KEYS = ['estimate', 'purchase', 'expense', 'sale_report'];

/** Saved pins in the user's order; unknown keys are dropped and an empty list falls back to the defaults. */
export function readShortcuts(saved?: string): string[] {
  const keys = (saved ?? '').split(',').filter((k) => SHORTCUTS.some((s) => s.key === k));
  return keys.length ? keys.slice(0, MAX_SHORTCUTS) : DEFAULT_KEYS;
}
