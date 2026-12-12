// Page designs (A4, A4 sideways, A5). One builder draws every page from a short description ("look"),
// so a fix to the GST table or the totals reaches all of them at once.
import { escapeHtml as e } from '@/lib/format';
import { docMeta } from '@/lib/docs';
import { inkOn, mix } from './color';
import { STACKS } from './options';
import {
  bankHtml, bizLines, itemsTable, logoHtml, m, metaRows, n2, notesText, page, partyLabel, partyLines,
  qrBlock, qtyFmt, RenderCtx, rgba, signatureHtml, taxTable, termsText, tint, totalRows, lineTaxableOf,
} from './shared';
import { SIZES, type Group, type Look, type SizeId, type TemplateDef } from './types';

/** Full GST table: taxable value and CGST/SGST (or IGST) beside every line. */
function gstTable(ctx: RenderCtx) {
  const hsn = ctx.opt.hsn && ctx.inv.lines.some((l) => l.hsn);
  const taxHead = ctx.inter ? '<th class="c-num">IGST</th>' : '<th class="c-num">CGST</th><th class="c-num">SGST</th>';
  const part = (tax: number, rate: number) => `<td class="c-num">${n2(tax)}<div class="sub">${Number(rate.toFixed(2))}%</div></td>`;
  const rows = ctx.inv.lines
    .map(
      (l, i) => `<tr><td class="c-n">${i + 1}</td><td class="c-item"><div class="it-name">${e(l.name)}</div></td>${hsn ? `<td>${e(l.hsn)}</td>` : ''}
      <td class="c-num">${qtyFmt(l.qty)} ${e(l.unit)}</td><td class="c-num">${n2(l.rate)}</td><td class="c-num">${n2(lineTaxableOf(l))}</td>
      ${ctx.inter ? part(l.tax, l.tax_rate) : part(l.tax / 2, l.tax_rate / 2) + part(l.tax / 2, l.tax_rate / 2)}<td class="c-num c-amt">${n2(l.amount)}</td></tr>`,
    )
    .join('');
  const sum = (f: (l: RenderCtx['inv']['lines'][number]) => number) => ctx.inv.lines.reduce((s, l) => s + f(l), 0);
  const tax = sum((l) => l.tax);
  return `<table class="items"><thead><tr><th class="c-n">#</th><th>Item</th>${hsn ? '<th>HSN/SAC</th>' : ''}<th class="c-num">Qty</th><th class="c-num">Rate</th><th class="c-num">Taxable</th>${taxHead}<th class="c-num">Amount</th></tr></thead>
  <tbody>${rows}<tr class="tfoot"><td></td><td>Total</td>${hsn ? '<td></td>' : ''}<td class="c-num">${qtyFmt(sum((l) => l.qty))}</td><td></td><td class="c-num">${n2(sum(lineTaxableOf))}</td>
  ${ctx.inter ? `<td class="c-num">${n2(tax)}</td>` : `<td class="c-num">${n2(tax / 2)}</td><td class="c-num">${n2(tax / 2)}</td>`}<td class="c-num c-amt">${n2(sum((l) => l.amount))}</td></tr></tbody></table>`;
}

/** Header artwork + markup. `on` is the text colour over the artwork. */
function header(ctx: RenderCtx, look: Look, c: string, c2: string, k: number) {
  const on = inkOn(c);
  const px = (n: number) => `${Math.round(n * k)}px`;
  const pay = docMeta(ctx.inv.type).pay;
  const name = `<div class="bname">${e(ctx.biz.name)}</div>`;
  const tag = ctx.biz.tagline ? `<div class="btag">${e(ctx.biz.tagline)}</div>` : '';
  const info = `<div class="bsub">${bizLines(ctx)}</div>`;
  const onArt = { bg: '#fff', fg: c, chip: true };
  const logo = (size = 56, art = false) => logoHtml(ctx, Math.round(size * k), art ? onArt : { bg: c, fg: on });
  const brand = (art = false, size = 56) => `<div class="brand">${logo(size, art)}<div>${name}${tag}${info}</div></div>`;
  const doc = `<div class="doc"><h1>${ctx.title}</h1><div class="no"># ${e(ctx.inv.number)}</div></div>`;
  const art = (svg: string) => `<div class="art">${svg}</div>`;

  switch (look.head) {
    case 'band':
      return { css: `.hd{background:${c};color:${on}} .hd h1,.hd .bname{color:${on}}`, html: `<div class="hd"><div class="top">${brand(true)}${doc}</div></div>` };
    case 'center':
      return {
        css: `.hd{text-align:center} .hd img,.hd .brandlogo>div{margin:0 auto} .hd .bsub{max-width:none;margin-top:${px(6)}} .rule{display:flex;align-items:center;gap:${px(14)};margin-top:${px(18)}} .rule i{flex:1;height:1px;background:${c}} .rule h1{margin:0}`,
        html: `<div class="hd"><div class="brandlogo">${logo(62)}</div><div style="height:${px(10)}"></div>${name}${tag}<div class="bsub">${bizLines(ctx, ' &nbsp;·&nbsp; ')}</div><div class="rule"><i></i><h1>${ctx.title}</h1><i></i></div></div>`,
      };
    case 'diagonal':
      return {
        css: `.hd{padding-bottom:${px(40)}} .hd h1,.hd .no{color:${on}}`,
        html: `${art(`<svg viewBox="0 0 800 190" preserveAspectRatio="none" style="width:100%;height:${px(176)};display:block"><path d="M800 0V120L470 0Z" fill="${c2}"/><path d="M800 0V96L536 0Z" fill="${c}"/><path d="M440 0H800V92H560Z" fill="${c}"/></svg>`)}<div class="hd"><div class="top">${brand()}${doc}</div></div>`,
      };
    case 'circle':
      return {
        css: `.hd{padding-bottom:${px(30)}} .hd h1,.hd .no{color:${on}}`,
        html: `${art(`<svg viewBox="0 0 800 220" style="width:100%;display:block"><circle cx="752" cy="-14" r="196" fill="${c2}" opacity=".35"/><circle cx="742" cy="-44" r="186" fill="${c}"/></svg>`)}<div class="hd"><div class="top">${brand()}${doc}</div></div>`,
      };
    case 'rail':
      return { css: `.pg{padding-left:${px(16)}} .railbar{position:absolute;left:0;top:0;bottom:0;width:${px(16)};background:linear-gradient(${c} 0 72%,${c2} 72% 100%)}`, html: `<div class="railbar"></div><div class="hd"><div class="top">${brand()}${doc}</div></div>` };
    case 'boxed':
      return {
        css: `.hd{padding-bottom:0} .bx{border:1px solid ${c};border-bottom:0} .bx h1{text-align:center;padding:${px(6)};font-size:${px(14)};border-bottom:1px solid ${c};background:${tint(c, 0.9)}} .bx .top{padding:${px(12)}} .bx .bsub{max-width:none}`,
        html: `<div class="hd"><div class="bx"><h1>${ctx.title}</h1><div class="top">${brand()}<div></div></div></div></div>`,
      };
    case 'total':
      return {
        css: `.big{display:flex;justify-content:space-between;align-items:flex-end;margin-top:${px(28)}} .big span{display:block;font-size:${px(10)};color:#77777d;margin-bottom:${px(4)}} .big b{font-size:${px(40)};line-height:1;letter-spacing:-.02em;color:${c}} .big h1{font-size:${px(18)}}`,
        html: `<div class="hd"><div class="top">${brand(false, 46)}</div><div class="big"><div><span>${pay ? (ctx.balance > 0.004 ? 'Amount due' : 'Paid in full') : 'Total'}</span><b>${m(ctx, pay && ctx.balance > 0.004 ? ctx.balance : ctx.inv.total)}</b></div>${doc}</div></div>`,
      };
    case 'twotone':
      return {
        css: `.hd{padding:0} .two{display:flex;align-items:stretch} .two>div{padding:${px(30)} ${px(40)}} .two .a{flex:1.5;background:${tint(c, 0.9)}} .two .b{flex:1;background:${c};color:${on};display:flex;flex-direction:column;justify-content:center} .two .b h1,.two .b .no{color:${on}} .two .doc{text-align:left}`,
        html: `<div class="hd"><div class="two"><div class="a">${brand()}</div><div class="b">${doc}</div></div></div>`,
      };
    case 'stripes':
      return { css: `.hd{padding-top:${px(44)}} .str{position:absolute;top:0;left:0;right:0} .str i{display:block}`, html: `<div class="str"><i style="height:${px(10)};background:${c}"></i><i style="height:${px(5)};background:${mix(c, '#FFFFFF', 0.4)};margin-top:${px(3)}"></i><i style="height:${px(2)};background:${c2};margin-top:${px(3)}"></i></div><div class="hd"><div class="top">${brand()}${doc}</div></div>` };
    case 'letterhead':
      // Space is left for paper that already has the shop's name printed on it.
      return { css: `.hd{padding-top:${px(150)}} .hd h1{text-align:center;font-size:${px(17)}}`, html: `<div class="hd"><h1>${ctx.title}</h1></div>` };
    case 'tab':
      return { css: `.tabt{display:inline-block;background:${c};color:${on};padding:${px(12)} ${px(26)};border-radius:0 0 ${px(14)} ${px(14)};margin-left:${px(40)}} .tabt h1{color:${on};font-size:${px(17)}} .hd{padding-top:${px(22)}}`, html: `<div class="tabt"><h1>${ctx.title}</h1></div><div class="hd"><div class="top">${brand()}<div class="doc"><div class="no">No.</div><b style="font-size:${px(16)}">${e(ctx.inv.number)}</b></div></div></div>` };
    case 'dots': {
      const dots = Array.from({ length: 78 }, (_, i) => `<circle cx="${8 + (i % 13) * 16}" cy="${8 + Math.floor(i / 13) * 16}" r="2.4" fill="${i % 5 === 0 ? c2 : c}" opacity="${(0.18 + ((i % 13) / 13) * 0.6).toFixed(2)}"/>`).join('');
      return { css: `.hd{padding-bottom:${px(24)}} .dotart{position:absolute;right:0;top:0;width:${px(216)}} .hd .doc{padding-top:${px(76)}}`, html: `<div class="dotart"><svg viewBox="0 0 208 96" style="width:100%;display:block">${dots}</svg></div><div class="hd"><div class="top">${brand()}${doc}</div></div>` };
    }
    case 'ribbon':
      return {
        css: `.hd{padding-bottom:0} .rib{position:relative;background:${c};color:${on};margin:${px(20)} ${px(-40)} 0 0;padding:${px(9)} ${px(40)} ${px(9)} ${px(20)};display:flex;justify-content:space-between;align-items:center;border-radius:${px(22)} 0 0 ${px(22)}} .rib h1,.rib .no{color:${on};margin:0} .rib h1{font-size:${px(18)}}`,
        html: `<div class="hd">${brand()}<div class="rib"><h1>${ctx.title}</h1><div class="no"># ${e(ctx.inv.number)}</div></div></div>`,
      };
    case 'blocks': {
      const a = [[0, 0, c], [1, 0, c2], [2, 0, mix(c, '#FFFFFF', 0.55)], [1, 1, c], [2, 1, c2], [2, 2, c]] as const;
      return { css: `.hd{padding-bottom:${px(20)}} .blk{position:absolute;right:0;top:0;width:${px(126)}} .hd .doc{padding-right:${px(106)}}`, html: `<div class="blk"><svg viewBox="0 0 3 3" style="width:100%;display:block">${a.map(([x, y, f]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${f}"/>`).join('')}</svg></div><div class="hd"><div class="top">${brand()}${doc}</div></div>` };
    }
    case 'frame': {
      const corner = (s: string) => `<svg viewBox="0 0 40 40" style="position:absolute;width:${px(34)};height:${px(34)};${s}"><path d="M2 38V2H38M8 38V8H38" fill="none" stroke="${c2}" stroke-width="1.4"/><circle cx="14" cy="14" r="2.4" fill="${c2}"/></svg>`;
      const p = px(14);
      return {
        css: `.fr{position:absolute;left:${px(18)};right:${px(18)};top:${px(18)};bottom:${px(18)};border:1px solid ${c}} .hd{text-align:center;padding-top:${px(46)}} .hd img,.hd .brandlogo>div{margin:0 auto} .hd .bsub{max-width:none} .hd h1{margin-top:${px(14)}} .gen{display:none}`,
        html: `<div class="fr"></div>${corner(`left:${p};top:${p}`)}${corner(`right:${p};top:${p};transform:scaleX(-1)`)}${corner(`left:${p};bottom:${p};transform:scaleY(-1)`)}${corner(`right:${p};bottom:${p};transform:scale(-1)`)}<div class="hd"><div class="brandlogo">${logoHtml(ctx, Math.round(60 * k), { round: true, bg: c, fg: on })}</div><div style="height:${px(8)}"></div>${name}${tag}<div class="bsub">${bizLines(ctx, ' &nbsp;·&nbsp; ')}</div><h1>${ctx.title}</h1></div>`,
      };
    }
    default:
      return { css: '', html: `<div class="hd"><div class="top">${brand()}${doc}</div></div>` };
  }
}

function tableCss(t: Look['table'], c: string, k: number) {
  const on = inkOn(c);
  const p = (a: number, b: number) => `${Math.round(a * k)}px ${Math.round(b * k)}px`;
  const base = `.items th{text-align:left;font-size:${(9.5 * k).toFixed(1)}px;font-weight:600;padding:${p(8, 7)};white-space:nowrap} .items th.c-num{text-align:right} .items td{padding:${p(8, 7)};vertical-align:top} .items .it-name{font-weight:600} .items .tfoot td{font-weight:700}`;
  const soft = tint(c, 0.93);
  return base + {
    lined: `.items th{color:${c};border-bottom:1.5px solid ${c}} .items td{border-bottom:1px solid #e9e9ec} .items .tfoot td{border-bottom:1.5px solid ${c}}`,
    zebra: `.items th{background:${c};color:${on}} .items tbody tr:nth-child(even) td{background:${soft}} .items .tfoot td{background:#fff !important;border-top:1.5px solid ${c}}`,
    grid: `.items{border:1px solid ${c}} .items th{background:${soft};color:#222;border:1px solid ${c};text-align:center} .items td{border-left:1px solid ${c};border-right:1px solid ${c}} .items .tfoot td{border:1px solid ${c};background:${soft}}`,
    gst: `.items{border:1px solid ${c}} .items th{background:${c};color:${on};border:1px solid ${c}} .items td{border:1px solid ${rgba(c, 0.28)}} .items .tfoot td{background:${soft}}`,
    solid: `.items th{background:${c};color:${on}} .items td{border-bottom:1px solid #e9e9ec} .items .tfoot td{background:${soft};border:0}`,
    minimal: `.items th{color:#85858b;font-weight:500} .items td{border-top:1px solid #efeff2} .items .tfoot td{border-top:1px solid #15171c}`,
    pill: `.items{border-collapse:separate;border-spacing:0 ${Math.round(5 * k)}px} .items th{color:#77777d;padding-bottom:0} .items td{background:${soft}} .items td:first-child{border-radius:${Math.round(9 * k)}px 0 0 ${Math.round(9 * k)}px} .items td:last-child{border-radius:0 ${Math.round(9 * k)}px ${Math.round(9 * k)}px 0} .items .tfoot td{background:none;color:${c}}`,
  }[t];
}

function totalCss(t: Look['total'], c: string, k: number) {
  const on = inkOn(c);
  const p = (a: number, b: number) => `${Math.round(a * k)}px ${Math.round(b * k)}px`;
  const r = Math.round(9 * k);
  const base = `.totals td{padding:${p(4, 2)};font-size:${(11 * k).toFixed(1)}px} .totals tr.muted td{color:#6b6b70} .totals tr.strong td{font-weight:700;font-size:${(15 * k).toFixed(1)}px}`;
  return base + {
    plain: `.totals tr.strong td{color:${c};border-top:1.5px solid ${c};padding-top:${Math.round(8 * k)}px}`,
    block: `.totals tr.strong td{background:${c};color:${on};padding:${p(9, 11)}}`,
    soft: `.totals tr.strong td{background:${tint(c, 0.88)};color:${c};padding:${p(9, 11)}} .totals tr.strong td:first-child{border-radius:${r}px 0 0 ${r}px} .totals tr.strong td:last-child{border-radius:0 ${r}px ${r}px 0}`,
    outline: `.totals{border:1px solid ${c}} .totals td{padding:${p(5, 10)};border-bottom:1px solid ${rgba(c, 0.25)}} .totals tr.strong td{background:${tint(c, 0.9)}}`,
    bar: `.totals tr.strong{display:none} .tbar{display:flex;justify-content:space-between;align-items:center;background:${c};color:${on};padding:${p(13, 18)};margin-top:${Math.round(14 * k)}px;font-size:${(11 * k).toFixed(1)}px} .tbar b{font-size:${(21 * k).toFixed(1)}px;white-space:nowrap;margin-left:${Math.round(16 * k)}px}`,
  }[t];
}

function partyHtml(ctx: RenderCtx, look: Look, c: string, k: number) {
  const px = (n: number) => `${Math.round(n * k)}px`;
  const who = `<div class="lbl">${partyLabel(ctx)}</div><div class="pname">${e(ctx.inv.party_name || 'Cash Sale')}</div><p>${partyLines(ctx)}</p>`;
  const rows = metaRows(ctx);
  const meta = `<table class="meta">${rows.map(([a, b]) => `<tr><td>${a}</td><td class="c-num"><b>${e(b)}</b></td></tr>`).join('')}</table>`;
  const base = `.pt{display:flex;gap:${px(16)};margin-top:${px(20)}} .pt>div{flex:1} .meta td{padding:${px(2)} 0;font-size:${(10.5 * k).toFixed(1)}px} .meta td:first-child{color:#77777d}`;
  const two = `<div class="pt"><div>${who}</div><div>${meta}</div></div>`;
  switch (look.party) {
    case 'cards':
      return { css: `${base} .pt>div{background:${tint(c, 0.94)};border-radius:${px(10)};padding:${px(12)} ${px(14)}}`, html: two };
    case 'boxed':
      return { css: `${base} .pt{gap:0;border:1px solid ${c};margin-top:${look.head === 'boxed' ? '0' : px(18)}} .pt>div{padding:${px(10)} ${px(12)}} .pt>div+div{border-left:1px solid ${c}}`, html: two };
    case 'edge':
      return { css: `${base} .pt>div:first-child{border-left:${px(3)} solid ${c};padding-left:${px(12)}}`, html: two };
    case 'strip':
      return {
        css: `${base} .st{display:flex;margin-top:${px(18)};border-top:1px solid ${rgba(c, 0.3)};border-bottom:1px solid ${rgba(c, 0.3)}} .st div{flex:1;padding:${px(9)} 0} .st span{display:block;font-size:${(9 * k).toFixed(1)}px;color:#77777d} .st b{font-size:${(11 * k).toFixed(1)}px}`,
        html: `<div class="st">${rows.map(([a, b]) => `<div><span>${a}</span><b>${e(b)}</b></div>`).join('')}</div><div class="pt"><div>${who}</div></div>`,
      };
    default:
      return { css: base, html: two };
  }
}

function renderPage(ctx: RenderCtx, look: Look, size: SizeId) {
  const [c, second] = ctx.color.split('|');
  const c2 = second ?? mix(c, '#FFFFFF', 0.45);
  const k = { A4: 1, A4L: 0.9, A5: 0.76, A5L: 0.76 }[size as string] ?? 1;
  // Sideways pages are short, so the lower half is laid out in three columns and spacing is tighter.
  const low = size === 'A4L' || size === 'A5L';
  const half = size === 'A5L';
  const px = (n: number) => `${Math.round(n * k)}px`;
  const font = STACKS[look.font];
  const hd = header(ctx, look, c, c2, k);
  const pt = partyHtml(ctx, look, c, k);
  const tax = look.table === 'gst' || half ? '' : taxTable(ctx);
  const bank = bankHtml(ctx);
  const box = (label: string, body: string) => (body ? `<div class="box"><div class="lbl">${label}</div><p>${body}</p></div>` : '');
  const strong = totalRows(ctx).find((r) => r.strong)!;
  const totals = `<table class="totals">${totalRows(ctx).map((r) => `<tr class="${r.strong ? 'strong' : ''}${r.muted ? ' muted' : ''}"><td>${r.label}</td><td class="c-num">${r.value}</td></tr>`).join('')}</table>`;
  const sign = ctx.opt.signature ? `<div class="sign"><div class="sf">For ${e(ctx.biz.name)}</div>${signatureHtml(ctx)}<div class="sl">Authorised Signatory</div></div>` : '';
  const words = look.total === 'bar' ? '' : box('Amount in words', ctx.words);
  const taxBox = tax ? `<div class="box"><div class="lbl">Tax summary</div>${tax}</div>` : '';
  const pay = bank || ctx.qr ? `<div class="box pay">${bank ? `<div><div class="lbl">Pay to</div><p>${bank}</p></div>` : ''}${qrBlock(ctx)}</div>` : '';
  const small = box('Terms', termsText(ctx)) + box('Notes', notesText(ctx));
  const left = low ? `<div class="lf two2"><div>${words}${taxBox}${small}</div><div>${pay}</div></div>` : `<div class="lf">${words}${taxBox}${pay}${small}</div>`;
  const right = `<div class="rt">${totals}${sign}</div>`;
  const css = `
    body{font-family:${font};font-size:${(11 * k).toFixed(1)}px}
    .hd{padding:${px(34)} ${px(40)} ${px(16)};position:relative} .art{position:absolute;left:0;right:0;top:0}
    .in{padding:0 ${px(40)} ${px(50)};position:relative}
    .top{display:flex;justify-content:space-between;align-items:flex-start;gap:${px(18)}} .brand{display:flex;gap:${px(14)};align-items:center}
    .bname{font-size:${px(20)};line-height:1.2;font-weight:700;color:${c}} .btag{font-size:${(10 * k).toFixed(1)}px;opacity:.75;margin-top:2px} .bsub{font-size:${(9.8 * k).toFixed(1)}px;opacity:.78;margin-top:${px(5)};max-width:${px(330)}}
    h1{margin:0;font-size:${px(25)};line-height:1.1;font-weight:700;color:${c}} .doc{text-align:right;flex:none} .no{font-size:${(11 * k).toFixed(1)}px;opacity:.8;margin-top:${px(5)}}
    .lbl{font-size:${(9.5 * k).toFixed(1)}px;font-weight:600;color:${c};margin-bottom:${px(4)}} .pname{font-size:${(13.5 * k).toFixed(1)}px;font-weight:700;margin-bottom:2px} p{margin:0;font-size:${(10 * k).toFixed(1)}px;color:#4c4c52}
    .items{margin-top:${look.party === 'boxed' && (look.table === 'grid' || look.table === 'gst') ? '0' : px(20)}}
    .lw{display:flex;gap:${px(28)};margin-top:${px(16)};align-items:flex-start} .lf{flex:1.25} .rt{flex:1} .box{margin-bottom:${px(13)}} .pay{display:flex;gap:${px(18)};align-items:center}
    .qr-svg svg{width:${px(74)};height:${px(74)}}
    .taxtbl{font-size:${(9.5 * k).toFixed(1)}px} .taxtbl th{text-align:left;color:#77777d;font-weight:500;padding:${px(3)} 4px ${px(3)} 0;border-bottom:1px solid #e3e3e6} .taxtbl th.c-num{text-align:right} .taxtbl td{padding:${px(3)} 4px ${px(3)} 0}
    .sign{text-align:right;margin-top:${px(22)}} .sf,.sl{font-size:${(10 * k).toFixed(1)}px;color:#55555b} .sl{display:inline-block;border-top:1px solid #cfcfd4;padding-top:4px}
    .gen{position:absolute;left:${px(40)};right:${px(40)};bottom:${px(16)};font-size:${(8.5 * k).toFixed(1)}px;color:#a0a0a6} .paid{top:${px(150)};right:${px(250)};font-size:${px(24)}}
    ${low ? `.two2{flex:2;display:flex;gap:${px(22)}} .two2>div{flex:1} .sub{display:inline;margin-left:3px} .sign{margin-top:${px(8)}} .sign svg{height:${px(40)} !important}` : ''}
    ${hd.css} ${pt.css} ${tableCss(look.table, c, k)} ${totalCss(look.total, c, k)}
    ${half ? `.hd{padding:${px(look.head === 'stripes' ? 30 : 18)} ${px(40)} ${px(6)}} .pt,.items{margin-top:${px(8)}} .items th,.items td{padding:${px(4)} ${px(7)}} .totals td{padding:${px(2)} ${px(8)} !important} .tbar{padding:${px(6)} ${px(14)};margin-top:${px(8)}} .lw{margin-top:${px(8)}} .in{padding-bottom:${px(26)}} .gen{bottom:${px(6)}} .lw .box{margin-bottom:${px(6)}}` : ''}`;
  const [width, minHeight] = SIZES[size].css;
  return page(
    css,
    `<div class="pg">${hd.html}<div class="in">${ctx.showPaid ? '<div class="paid" style="top:0;right:40%">PAID</div>' : ''}${pt.html}${look.table === 'gst' ? gstTable(ctx) : itemsTable(ctx)}
    ${look.total === 'bar' ? `<div class="tbar"><span>${ctx.words}</span><b>${strong.value}</b></div>` : ''}
    <div class="lw">${look.flip ? right + left : left + right}</div></div></div><div class="gen">Generated with Ascel Bill · ${e(ctx.inv.number)}</div>`,
    { width, minHeight },
  );
}

const BLUES = ['#4A7099', '#1D2D3D', '#1F5FBF', '#0B7A75', '#5B3FA8', '#B3262E', '#2B2B2E'];
const WARM = ['#B5543B', '#A8823A', '#2F6F5E', '#6B3F69', '#1D2D3D', '#B3262E', '#2B2B2E'];
const INK = ['#2B2B2E', '#1D2D3D', '#2F6F5E', '#7A1E2C', '#4A7099'];
const PAIRS = ['#1D2D3D|#E0A030', '#0B5E5A|#E07A5F', '#5B3FA8|#F2A65A', '#B3262E|#2B2B2E', '#1F5FBF|#7FC8F8', '#2F6F5E|#C9D26B'];

type Row = [id: string, name: string, blurb: string, size: SizeId, group: Group, palettes: string[], look: Look, flags?: 'premium' | 'duo' | 'premium duo'];

const ROWS: Row[] = [
  // Modern
  ['harbour', 'Harbour', 'Full colour top with soft cards.', 'A4', 'Modern', BLUES, { head: 'band', party: 'cards', table: 'lined', total: 'soft', font: 'sans' }],
  ['tabby', 'Folder Tab', 'Title hangs from the top like a file tab.', 'A4', 'Modern', BLUES, { head: 'tab', party: 'edge', table: 'pill', total: 'soft', font: 'round' }],
  ['confetti', 'Dot Grid', 'Light dot pattern in your two colours.', 'A4', 'Modern', PAIRS, { head: 'dots', party: 'plain', table: 'zebra', total: 'block', font: 'sans' }, 'duo'],
  ['orbit', 'Orbit', 'Large round corner with the bill title.', 'A4', 'Modern', PAIRS, { head: 'circle', party: 'cards', table: 'pill', total: 'soft', font: 'round' }, 'premium duo'],
  // Bold
  ['slant', 'Slant', 'Sharp diagonal corner in two colours.', 'A4', 'Bold', PAIRS, { head: 'diagonal', party: 'edge', table: 'solid', total: 'block', font: 'sans' }, 'premium duo'],
  ['mosaic', 'Mosaic', 'Stepped colour blocks in the corner.', 'A4', 'Bold', PAIRS, { head: 'blocks', party: 'plain', table: 'solid', total: 'block', font: 'sans' }, 'duo'],
  ['duplex', 'Duplex', 'Half light, half colour header.', 'A4', 'Bold', BLUES, { head: 'twotone', party: 'plain', table: 'zebra', total: 'bar', font: 'sans' }],
  ['pennant', 'Pennant', 'A ribbon carries the bill number.', 'A4', 'Bold', WARM, { head: 'ribbon', party: 'cards', table: 'solid', total: 'block', font: 'round' }],
  // Minimal
  ['headline', 'Amount First', 'The amount to pay is the first thing seen.', 'A4', 'Minimal', INK, { head: 'total', party: 'strip', table: 'minimal', total: 'plain', font: 'sans' }],
  ['margin', 'Margin', 'A slim colour edge, lots of white space.', 'A4', 'Minimal', BLUES, { head: 'rail', party: 'plain', table: 'minimal', total: 'plain', font: 'sans' }],
  ['typewriter', 'Typewriter', 'Typed look for studios and freelancers.', 'A4', 'Minimal', INK, { head: 'row', party: 'strip', table: 'minimal', total: 'plain', font: 'mono' }],
  // Elegant
  ['heirloom', 'Heirloom', 'Framed page for jewellers and boutiques.', 'A4', 'Elegant', ['#5A1F2B|#B8923F', '#1D2D3D|#B8923F', '#24463A|#C2A15A', '#2B2B2E|#A8823A'], { head: 'frame', party: 'plain', table: 'lined', total: 'plain', font: 'serif' }, 'premium duo'],
  ['salon', 'Salon', 'Centred name with fine rules.', 'A4', 'Elegant', WARM, { head: 'center', party: 'strip', table: 'lined', total: 'soft', font: 'serif' }],
  // Classic
  ['stationer', 'Stationer', 'Three lines on top, familiar layout.', 'A4', 'Classic', PAIRS, { head: 'stripes', party: 'boxed', table: 'solid', total: 'outline', font: 'sans' }, 'duo'],
  ['letterhead', 'Own Letterhead', 'Leaves the top blank for your printed paper.', 'A4', 'Classic', INK, { head: 'letterhead', party: 'boxed', table: 'grid', total: 'outline', font: 'sans' }],
  // GST detail
  ['taxgrid', 'GST Grid', 'CGST and SGST beside every item.', 'A4', 'GST detail', INK, { head: 'boxed', party: 'boxed', table: 'gst', total: 'outline', font: 'sans' }],
  ['taxclean', 'GST Clean', 'Full tax columns, modern look.', 'A4', 'GST detail', BLUES, { head: 'row', party: 'cards', table: 'gst', total: 'soft', font: 'sans' }],
  ['taxwide', 'GST Wide', 'Sideways A4 for long item names.', 'A4L', 'GST detail', INK, { head: 'stripes', party: 'boxed', table: 'gst', total: 'block', font: 'sans' }],
  // Half page
  ['a5simple', 'Half Simple', 'Everyday counter bill on half a page.', 'A5', 'Half page', BLUES, { head: 'row', party: 'edge', table: 'lined', total: 'soft', font: 'sans' }],
  ['a5band', 'Half Colour', 'Colour header, half the paper.', 'A5', 'Half page', BLUES, { head: 'band', party: 'plain', table: 'zebra', total: 'block', font: 'sans' }],
  ['a5book', 'Bill Book', 'Like a page from a printed bill book.', 'A5', 'Half page', ['#B3262E', '#1F5FBF', '#2F6F5E', '#2B2B2E'], { head: 'boxed', party: 'boxed', table: 'grid', total: 'outline', font: 'serif' }],
  ['a5tax', 'Half GST', 'Tax columns on half a page.', 'A5', 'Half page', INK, { head: 'center', party: 'boxed', table: 'gst', total: 'outline', font: 'sans' }],
  ['a5slant', 'Half Slant', 'Two-colour corner, compact.', 'A5', 'Half page', PAIRS, { head: 'diagonal', party: 'plain', table: 'solid', total: 'block', font: 'round' }, 'premium duo'],
  ['a5wide', 'Half Sideways', 'Two bills fit on one A4 sheet.', 'A5L', 'Half page', BLUES, { head: 'row', party: 'boxed', table: 'grid', total: 'outline', font: 'sans' }],
  ['a5bar', 'Half Total Bar', 'Sideways with a bold total strip.', 'A5L', 'Half page', WARM, { head: 'stripes', party: 'plain', table: 'solid', total: 'bar', font: 'sans', flip: true }],
];

export const MORE_BILLS: TemplateDef[] = ROWS.map(([id, name, blurb, size, group, palettes, look, flags]) => ({
  id, name, blurb, size, group, palettes, look,
  premium: flags?.includes('premium'),
  duo: flags?.includes('duo'),
  render: (ctx) => renderPage(ctx, look, size),
}));
