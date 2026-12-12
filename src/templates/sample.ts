import type { FullInvoice, InvoiceLine } from '@/db/types';
import { computeLine, computeTotals } from '@/lib/calc';
import { todayISO } from '@/lib/format';

/** A pretend bill, so designs can be tried before the first sale is made. */
export function sampleInvoice(state = ''): FullInvoice {
  const line = (name: string, hsn: string, qty: number, unit: string, rate: number, tax_rate: number): InvoiceLine =>
    computeLine({ item_id: null, name, hsn, unit, qty, rate, discount: 0, tax_rate, tax: 0, amount: 0 });
  const lines = [
    line('Cotton Shirt, Blue', '6205', 2, 'pcs', 850, 5),
    line('Leather Belt', '4203', 1, 'pcs', 640, 18),
    line('Canvas Backpack', '4202', 1, 'pcs', 1450, 18),
    line('Handkerchief Set', '6213', 3, 'box', 120, 5),
  ];
  const t = computeTotals(lines, { roundOff: true });
  const date = todayISO();
  return {
    id: 0, type: 'sale', number: 'INV-101', party_id: null, party_name: 'Sample Customer', party_phone: '98000 00000',
    party_address: '12 Market Road', party_gstin: '', party_state: state, date, due_date: date,
    subtotal: t.subtotal, discount: 0, tax: t.tax, shipping: 0, round_off: t.roundOff, total: t.total, received: 1000,
    payment_mode: 'Cash', notes: '', terms: '', template: '', color: '', created_at: date, lines,
  };
}
