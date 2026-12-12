// Receipt-roll designs: 2 inch (58 mm), 3 inch (80 mm) and 4 inch. Pure black, because rolls print one colour.
import { escapeHtml as e, groupIN } from '@/lib/format';
import { STACKS } from './options';
import { bizLines, logoHtml, n2, page, partyLines, qrBlock, qtyFmt, RenderCtx, taxTable, termsText, totalRows } from './shared';
import { SIZES, type SizeId, type TemplateDef } from './types';

interface Roll {
  lines: 'stack' | 'table';
  title: 'plain' | 'invert' | 'box' | 'token';
  rule: 'dash' | 'line' | 'double' | 'dots';
  font: 'mono' | 'sans' | 'serif';
  logo?: boolean;
  tax?: boolean;
  invertTotal?: boolean;
}

function renderRoll(ctx: RenderCtx, r: Roll, size: SizeId) {
  const narrow = size === 'T58';
  const wide = size === 'T112';
  const f = narrow ? 8.6 : wide ? 11 : 10;
  const rule = { dash: '1px dashed', line: '1px solid', double: '3px double', dots: '2px dotted' }[r.rule];
  const css = `
    body{font:${f}px/1.4 ${STACKS[r.font]};color:#000} .w{padding:${narrow ? '10px 7px 16px' : '14px 12px 20px'}} .c{text-align:center}
    .bn{font-weight:700;font-size:${narrow ? 13 : wide ? 19 : 16}px;line-height:1.2;margin-top:5px} .hr{border-top:${rule} #000;margin:7px 0} .row{display:flex;justify-content:space-between;gap:6px} .row span:last-child{white-space:nowrap}
    .tt{font-weight:700;font-size:${f + 1}px} .tt.invert{background:#000;color:#fff;padding:4px 0} .tt.box{border:1.5px solid #000;padding:3px 0} .token{font-size:${narrow ? 22 : 30}px;font-weight:800;line-height:1.15}
    .it{margin:4px 0} .b{font-weight:700} .tot{font-weight:700;font-size:${f + 3}px;margin:3px 0} .tot.inv{background:#000;color:#fff;padding:4px 6px}
    table.ln th{font-size:${f - 0.4}px;text-align:left;border-bottom:1px solid #000;padding:2px 0} table.ln td{padding:3px 0;vertical-align:top} table.ln th.c-num{text-align:right} table.ln .c-num{padding-left:${narrow ? 4 : 8}px}
    .taxtbl{font-size:${f - 1.4}px} .taxtbl th{text-align:left;font-weight:700} .taxtbl th.c-num{text-align:right}
    .qr{flex-direction:column;text-align:center} .qr-svg svg{width:${narrow ? 90 : 112}px;height:${narrow ? 90 : 112}px} .sm{font-size:${f - 1}px}`;
  const items =
    r.lines === 'table'
      ? `<table class="ln"><thead><tr><th>Item</th><th class="c-num">Qty</th>${narrow ? '' : '<th class="c-num">Rate</th>'}<th class="c-num">Amt</th></tr></thead><tbody>${ctx.inv.lines
          .map((l) => `<tr><td>${e(l.name)}${wide && ctx.opt.hsn && l.hsn ? `<div class="sm">HSN ${e(l.hsn)}</div>` : ''}</td><td class="c-num">${qtyFmt(l.qty)}</td>${narrow ? '' : `<td class="c-num">${groupIN(l.rate, 2)}</td>`}<td class="c-num">${n2(l.amount)}</td></tr>`)
          .join('')}</tbody></table>`
      : ctx.inv.lines
          .map((l) => `<div class="it"><div class="b">${e(l.name)}</div><div class="row"><span>${qtyFmt(l.qty)} x ${n2(l.rate)}${l.tax_rate ? ` +${l.tax_rate}%` : ''}</span><span>${n2(l.amount)}</span></div></div>`)
          .join('');
  const hr = '<div class="hr"></div>';
  const tax = r.tax ? taxTable(ctx) : '';
  return page(
    css,
    `<div class="w"><div class="c">${r.logo ? `<div style="display:flex;justify-content:center">${logoHtml(ctx, narrow ? 36 : 48, { round: true, bg: '#000' })}</div>` : ''}<div class="bn">${e(ctx.biz.name)}</div><div>${bizLines(ctx)}</div></div>
    ${r.title === 'token' ? `${hr}<div class="c"><div>${ctx.title}</div><div class="token">${e(ctx.inv.number)}</div></div>` : `${r.title === 'plain' ? hr : '<div style="height:8px"></div>'}<div class="c tt ${r.title}">${ctx.title}</div>`}
    <div class="row" style="margin-top:4px"><span>${r.title === 'token' ? 'Date' : `No: ${e(ctx.inv.number)}`}</span><span>${e(ctx.inv.date)}</span></div>
    ${ctx.inv.party_name ? `<div>To: <b>${e(ctx.inv.party_name)}</b>${wide ? `<div class="sm">${partyLines(ctx)}</div>` : ctx.inv.party_phone ? ` (${e(ctx.inv.party_phone)})` : ''}</div>` : ''}
    ${hr}${items}${hr}
    ${totalRows(ctx).map((t) => `<div class="row ${t.strong ? `tot${r.invertTotal ? ' inv' : ''}` : ''}"><span>${t.label}</span><span>${t.value}</span></div>`).join('')}
    ${tax ? hr + tax : ''}${hr}<div class="sm">${ctx.words}</div>
    ${ctx.qr ? `${hr}<div style="display:flex;justify-content:center">${qrBlock(ctx)}</div>` : ''}
    ${termsText(ctx) ? `${hr}<div class="c sm">${termsText(ctx)}</div>` : ''}${hr}<div class="c sm">Powered by Ascel Bill</div></div>`,
    { width: SIZES[size].css[0], minHeight: 'auto' },
  );
}

/**
 * Height in points for a roll. The printer needs it before the page is laid out, so it is worked out
 * from the content and kept slightly generous: a little blank paper is fine, a cut-off total is not.
 */
export function rollHeight(ctx: RenderCtx, widthPt: number, columns = false) {
  const perLine = widthPt < 200 ? 34 : widthPt < 260 ? 42 : 60; // characters that fit across
  const wraps = (s: string) => Math.max(1, Math.ceil(s.length / perLine));
  const { inv, biz, opt } = ctx;
  const text =
    wraps(biz.name) * 1.6 + wraps(biz.address) + 4 + wraps(inv.party_name + inv.party_phone) + (widthPt > 260 ? wraps(inv.party_address) + 3 : 0) +
    inv.lines.reduce((s, l) => s + (columns ? Math.ceil(l.name.length / (perLine * 0.45)) + (widthPt > 260 ? 1.4 : 0.6) : wraps(l.name) + 1.5), 0) +
    totalRows(ctx).length * 1.1 + 1 + (opt.tax ? ctx.breakup.length + 2 : 0) + wraps(ctx.words) +
    wraps(termsText(ctx)) + (termsText(ctx).match(/<br/g)?.length ?? 0);
  const px = text * (widthPt < 200 ? 12.6 : widthPt < 260 ? 14.2 : 16) + (widthPt < 200 ? 80 : 125) + (opt.logo ? 70 * { s: 0.8, m: 1, l: 1.35 }[opt.logoSize] : 0) + (ctx.qr ? (widthPt < 200 ? 140 : 165) : 0);
  return Math.ceil(px * 0.75);
}

const ROWS: [id: string, name: string, blurb: string, size: SizeId, roll: Roll][] = [
  ['roll-counter', 'Counter', 'Item, qty, rate and amount in columns.', 'T80', { lines: 'table', title: 'plain', rule: 'dash', font: 'sans', logo: true }],
  ['roll-bold', 'Bold Strip', 'Black title and total, easy to spot.', 'T80', { lines: 'stack', title: 'invert', rule: 'line', font: 'sans', logo: true, invertTotal: true }],
  ['roll-gst', 'GST Roll', 'With the tax summary for GST shops.', 'T80', { lines: 'table', title: 'box', rule: 'line', font: 'mono', tax: true }],
  ['roll-cafe', 'Cafe Token', 'Large bill number for calling orders.', 'T80', { lines: 'stack', title: 'token', rule: 'dots', font: 'sans', logo: true }],
  ['roll-classic', 'Bazaar', 'Old-style receipt with double rules.', 'T80', { lines: 'table', title: 'plain', rule: 'double', font: 'serif' }],
  ['mini-plain', 'Mini', 'Smallest roll, uses the least paper.', 'T58', { lines: 'stack', title: 'plain', rule: 'dash', font: 'mono' }],
  ['mini-table', 'Mini Columns', 'Columns on a 2 inch roll.', 'T58', { lines: 'table', title: 'box', rule: 'line', font: 'sans', logo: true }],
  ['mini-bold', 'Mini Bold', 'Black strips on a 2 inch roll.', 'T58', { lines: 'stack', title: 'invert', rule: 'line', font: 'sans', logo: true, invertTotal: true }],
  ['mini-token', 'Mini Token', 'Big number for stalls and food carts.', 'T58', { lines: 'stack', title: 'token', rule: 'dots', font: 'sans' }],
  ['roll-wide', 'Wide Roll', 'Room for HSN, address and tax details.', 'T112', { lines: 'table', title: 'box', rule: 'line', font: 'sans', logo: true, tax: true }],
];

export const THERMAL_BILLS: TemplateDef[] = ROWS.map(([id, name, blurb, size, roll]) => ({
  id, name, blurb, size, group: 'Thermal', palettes: ['#000000'], columns: roll.lines === 'table',
  render: (ctx) => renderRoll(ctx, roll, size),
}));
