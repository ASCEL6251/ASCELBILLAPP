import type { Business } from '@/db/types';

/** What the shopkeeper can change on every bill, whichever design is picked. Saved as JSON in business.bill_design. */
export interface BillOptions {
  font: FontChoice;
  logo: boolean;
  logoSize: 's' | 'm' | 'l';
  bank: boolean;
  qr: boolean;
  signature: boolean;
  terms: boolean;
  tax: boolean;
  hsn: boolean;
  /** Printed instead of "Invoice" / "Tax Invoice" on sales. Empty = automatic. */
  title: string;
}

export type FontChoice = 'auto' | 'sans' | 'serif' | 'mono' | 'round';

export const DEFAULT_BILL_OPTIONS: BillOptions = {
  font: 'auto', logo: true, logoSize: 'm', bank: true, qr: true, signature: true, terms: true, tax: true, hsn: true, title: '',
};

export function parseJson<T extends object>(raw: string | undefined, fallback: T): T {
  try {
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === 'object' ? { ...fallback, ...v } : fallback;
  } catch {
    return fallback;
  }
}

export const billOptions = (biz: Business) => parseJson(biz.bill_design, DEFAULT_BILL_OPTIONS);

/** Font stacks for HTML pages. System fonts only, so a bill prints the same with no internet. */
export const STACKS: Record<Exclude<FontChoice, 'auto'>, string> = {
  sans: "-apple-system, 'Helvetica Neue', Helvetica, Roboto, Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', 'Noto Serif', serif",
  mono: "Menlo, 'SF Mono', 'Droid Sans Mono', 'Courier New', monospace",
  round: "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', Nunito, Roboto, sans-serif",
};
