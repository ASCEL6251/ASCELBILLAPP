// Visiting cards, drawn as one SVG per side. The same drawing is shown in the app, saved as a picture
// and placed on the PDF, so what the shopkeeper sees is what the printer prints.
// Units: 10 per millimetre. 90 × 54 mm is the usual Indian card size.
import qrGenerator from 'qrcode-generator';
import type { Business } from '@/db/types';
import { initials } from '@/lib/format';
import { deepen, inkOn, isHex, logoColors, mix, partner } from './color';
import { parseJson, STACKS, type FontChoice } from './options';

export interface CardOptions {
  template: string;
  /** Empty = follow the logo, then the business colour. May be "main|accent". */
  color: string;
  font: FontChoice;
  person: string;
  role: string;
  website: string;
  qr: 'contact' | 'upi' | 'none';
  logo: boolean;
  tagline: boolean;
  phone: boolean;
  email: boolean;
  address: boolean;
  gstin: boolean;
}

export const DEFAULT_CARD_OPTIONS: CardOptions = {
  template: 'crisp', color: '', font: 'auto', person: '', role: '', website: '', qr: 'contact',
  logo: true, tagline: true, phone: true, email: true, address: true, gstin: true,
};

export const cardOptions = (biz: Business) => parseJson(biz.card_design, DEFAULT_CARD_OPTIONS);

/** Where the drawing will be shown: text needs different font names and escaping in each. */
export type CardTarget = 'html' | 'ios' | 'android';

const NATIVE_FONTS = {
  ios: { sans: 'Helvetica Neue', serif: 'Georgia', mono: 'Menlo', round: 'Arial Rounded MT Bold' },
  android: { sans: 'sans-serif', serif: 'serif', mono: 'monospace', round: 'sans-serif-medium' },
};

type Align = 'start' | 'middle' | 'end';
interface TextOpts { w: number; size: number; fill: string; weight?: number; align?: Align; min?: number; opacity?: number; font?: FontChoice; spacing?: number }

const ICONS = {
  phone: '<path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>',
  mail: '<path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>',
  pin: '<path d="M12 2C8.1 2 5 5.1 5 9c0 5.3 7 13 7 13s7-7.7 7-13c0-3.9-3.1-7-7-7zm0 9.5c-1.4 0-2.5-1.1-2.5-2.5s1.1-2.5 2.5-2.5 2.5 1.1 2.5 2.5-1.1 2.5-2.5 2.5z"/>',
  web: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15 15 0 0 0-1.3-3.4A8 8 0 0 1 18.900 8zM12 4c.8 1.200 1.500 2.500 1.900 4h-3.800c.4-1.500 1.100-2.800 1.900-4zM4.300 14a8 8 0 0 1 0-4h3.400a16 16 0 0 0 0 4zm.8 2h3c.3 1.200.7 2.400 1.300 3.400A8 8 0 0 1 5.100 16zm3-8h-3a8 8 0 0 1 4.300-3.400A15 15 0 0 0 8.100 8zM12 20c-.8-1.200-1.500-2.500-1.900-4h3.800c-.4 1.500-1.100 2.800-1.900 4zm2.300-6H9.700a14 14 0 0 1 0-4h4.600a14 14 0 0 1 0 4zm.3 5.400c.6-1 1-2.200 1.300-3.400h3a8 8 0 0 1-4.300 3.400zm1.700-5.400a16 16 0 0 0 0-4h3.400a8 8 0 0 1 0 4z"/>',
  id: '<path d="M6 2h9l5 5v13c0 1.100-.9 2-2 2H6c-1.100 0-2-.9-2-2V4c0-1.100.9-2 2-2zm2 10v2h8v-2zm0 4v2h6v-2zm0-8v2h4V8z"/>',
};

/** Rough average letter width, as a share of the font size. Good enough to shrink or wrap long names. */
const WIDTH = { sans: 0.55, serif: 0.54, mono: 0.61, round: 0.6 };

function pen(biz: Business, o: CardOptions, target: CardTarget, defFont: Exclude<FontChoice, 'auto'>) {
  const base = o.font === 'auto' ? defFont : o.font;
  const family = (f: FontChoice = base) => (target === 'html' ? STACKS[f === 'auto' ? base : f] : NATIVE_FONTS[target][f === 'auto' ? base : f]);
  const esc = (s: string) => (target === 'html' ? s.replace(/&/g, '&amp;').replace(/</g, '&lt;') : s.replace(/</g, '‹').replace(/>/g, '›'));
  const widthOf = (s: string, size: number, weight = 400) => s.length * size * WIDTH[base] * (weight >= 600 ? 1.06 : 1);

  const raw = (x: number, y: number, s: string, t: Omit<TextOpts, 'w'>) =>
    `<text x="${x}" y="${y}" font-family="${family(t.font)}" font-size="${t.size}" font-weight="${t.weight ?? 400}" fill="${t.fill}" text-anchor="${t.align ?? 'start'}"${t.opacity ? ` fill-opacity="${t.opacity}"` : ''}${t.spacing ? ` letter-spacing="${t.spacing}"` : ''}>${esc(s)}</text>`;

  /** One line that shrinks to fit, and only then is cut with "…". */
  const text = (x: number, y: number, s: string, t: TextOpts) => {
    if (!s) return '';
    let size = t.size;
    const min = t.min ?? t.size * 0.55;
    while (size > min && widthOf(s, size, t.weight) + (t.spacing ?? 0) * s.length > t.w) size -= 1;
    const room = Math.floor(t.w / (widthOf('x', size, t.weight) + (t.spacing ?? 0)));
    return raw(x, y, s.length > room ? `${s.slice(0, Math.max(1, room - 1)).trim()}…` : s, { ...t, size });
  };

  const wrap = (s: string, w: number, size: number, max: number) => {
    const out: string[] = [];
    for (const word of s.replace(/\s+/g, ' ').trim().split(' ')) {
      const last = out[out.length - 1];
      if (last !== undefined && widthOf(`${last} ${word}`, size) <= w) out[out.length - 1] = `${last} ${word}`;
      else out.push(word);
    }
    if (out.length > max) return [...out.slice(0, max - 1), `${out.slice(max - 1).join(' ').slice(0, Math.floor(w / widthOf('x', size)) - 1)}…`];
    return out;
  };

  const rows: { icon: keyof typeof ICONS; text: string; lines?: number }[] = [];
  if (o.phone && (biz.phone || biz.phone2)) rows.push({ icon: 'phone', text: [biz.phone, biz.phone2].filter(Boolean).join(', ') });
  if (o.email && biz.email) rows.push({ icon: 'mail', text: biz.email });
  if (o.website) rows.push({ icon: 'web', text: o.website });
  if (o.address && biz.address) rows.push({ icon: 'pin', text: `${biz.address}${biz.pincode && !biz.address.includes(biz.pincode) ? ` - ${biz.pincode}` : ''}`, lines: 2 });
  if (o.gstin && biz.gstin) rows.push({ icon: 'id', text: `GSTIN ${biz.gstin}` });

  /** Contact details. `bottom` is the baseline of the last line, so blocks always sit on the same edge. */
  const contacts = (x: number, bottom: number, w: number, t: { fill: string; icon?: string; size?: number; align?: Align }) => {
    const size = t.size ?? 24;
    const step = size * 1.5;
    const align = t.align ?? 'start';
    const icons = !!t.icon && align === 'start';
    const inner = icons ? w - size * 1.6 : w;
    const lines = rows.flatMap((r) => wrap(r.text, inner, size, r.lines ?? 1).map((s, i) => ({ s, icon: i === 0 ? r.icon : null })));
    const top = bottom - (lines.length - 1) * step;
    const svg = lines
      .map((l, i) => {
        const y = top + i * step;
        const pic = icons && l.icon ? `<g transform="translate(${x} ${y - size * 0.86}) scale(${size / 23})" fill="${t.icon}">${ICONS[l.icon]}</g>` : '';
        return pic + raw(icons ? x + size * 1.6 : x, y, l.s, { size, fill: t.fill, align });
      })
      .join('');
    return { svg, top: top - size };
  };

  /** Logo in a square box; falls back to the initials. `chip` puts white behind it on coloured paper. */
  const logo = (x: number, y: number, s: number, t: { bg: string; fg: string; chip?: boolean; round?: boolean }) => {
    if (!o.logo) return '';
    const r = t.round ? s / 2 : s * 0.18;
    if (biz.logo) {
      const pad = t.chip ? s * (t.round ? 0.15 : 0.08) : 0;
      return `${t.chip ? `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="#FFFFFF"/>` : ''}<image x="${x + pad}" y="${y + pad}" width="${s - pad * 2}" height="${s - pad * 2}" preserveAspectRatio="xMidYMid meet" href="${biz.logo}"/>`;
    }
    return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="${t.bg}"/>${raw(x + s / 2, y + s * 0.635, initials(biz.name || 'A'), { size: s * 0.38, fill: t.fg, weight: 700, align: 'middle' })}`;
  };

  const qr = (x: number, y: number, s: number) => {
    const data =
      o.qr === 'upi' && biz.upi
        ? `upi://pay?pa=${encodeURIComponent(biz.upi)}&pn=${encodeURIComponent(biz.name)}&cu=INR`
        : o.qr === 'contact' && (biz.phone || biz.email)
          ? ['BEGIN:VCARD', 'VERSION:3.0', `FN:${o.person || biz.name}`, `ORG:${biz.name}`, biz.phone && `TEL:${biz.phone}`, biz.email && `EMAIL:${biz.email}`, o.website && `URL:${o.website}`, 'END:VCARD'].filter(Boolean).join('\n')
          : '';
    if (!data) return '';
    try {
      // The library keeps one byte per character, so names in Bengali or Hindi are turned into UTF-8 first.
      const q = qrGenerator(0, 'M');
      q.addData(unescape(encodeURIComponent(data)));
      q.make();
      const n = q.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      const pad = s * 0.07;
      return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.06}" fill="#FFFFFF"/><g transform="translate(${x + pad} ${y + pad}) scale(${(s - pad * 2) / n})"><path d="${d}" fill="#111111"/></g>`;
    } catch {
      return '';
    }
  };

  const tag = o.tagline ? biz.tagline : '';
  return { biz, o, text, contacts, logo, qr, tag, name: biz.name || 'Your business', who: o.person, role: o.role };
}

type Pen = ReturnType<typeof pen>;
interface Tone { c: string; c2: string; on: string; soft: string; ink: string; grey: string }

export interface CardDef {
  id: string;
  name: string;
  group: CardGroup;
  vertical?: boolean;
  font: Exclude<FontChoice, 'auto'>;
  /** Paper colour of the back. */
  back: 'color' | 'soft' | 'white';
  premium?: boolean;
  dark?: boolean;
  front: (p: Pen, t: Tone) => string;
}

export const CARD_GROUPS = ['Simple', 'Bold', 'Elegant', 'Pattern', 'Tall'] as const;
type CardGroup = (typeof CARD_GROUPS)[number];

const bg = (fill: string, w = 900, h = 540) => `<rect x="0" y="0" width="${w}" height="${h}" fill="${fill}"/>`;

/** Owner name and role as a small block; nothing at all when the owner's name is not filled in. */
const person = (p: Pen, x: number, y: number, w: number, fill: string, align: Align = 'start', size = 30) =>
  p.who ? p.text(x, y, p.who, { w, size, fill, weight: 600, align }) + p.text(x, y + size * 1.05, p.role, { w, size: size * 0.72, fill, align, opacity: 0.75 }) : '';

const CARDS: CardDef[] = [
  {
    id: 'crisp', name: 'Crisp', group: 'Simple', font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF')}<rect x="0" y="0" width="14" height="540" fill="${t.c}"/>${p.logo(64, 56, 110, { bg: t.c, fg: t.on })}
      ${p.text(p.o.logo ? 200 : 64, 108, p.name, { w: p.o.logo ? 640 : 776, size: 50, fill: t.ink, weight: 700 })}${p.text(p.o.logo ? 200 : 64, 150, p.tag, { w: 640, size: 25, fill: t.grey })}
      ${person(p, 64, 246, 760, t.c)}${p.contacts(64, 484, 770, { fill: t.ink, icon: t.c }).svg}`,
  },
  {
    id: 'panel', name: 'Side Panel', group: 'Bold', font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF')}<rect x="0" y="0" width="300" height="540" fill="${t.c}"/>${p.logo(75, 150, 150, { bg: '#FFFFFF', fg: t.c, chip: true })}${p.text(150, 350, p.tag, { w: 250, size: 22, fill: t.on, align: 'middle', opacity: 0.85 })}
      ${p.text(350, 112, p.name, { w: 500, size: 46, fill: t.c, weight: 700 })}${person(p, 350, 172, 500, t.ink)}${p.contacts(350, 480, 510, { fill: t.ink, icon: t.c }).svg}`,
  },
  {
    id: 'slash', name: 'Slash', group: 'Bold', font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF')}<path d="M560 0H900V540H760Z" fill="${t.c2}"/><path d="M610 0H900V540H810Z" fill="${t.c}"/>${p.logo(722, 60, 120, { bg: '#FFFFFF', fg: t.c, chip: true })}
      ${p.text(60, 116, p.name, { w: 490, size: 46, fill: t.ink, weight: 700 })}${p.text(60, 156, p.tag, { w: 490, size: 24, fill: t.grey })}${person(p, 60, 234, 490, t.c)}${p.contacts(60, 484, 590, { fill: t.ink, icon: t.c }).svg}`,
  },
  {
    id: 'ripple', name: 'Ripple', group: 'Pattern', font: 'round', back: 'soft',
    front: (p, t) => `${bg('#FFFFFF')}<path d="M0 0H900V126C720 210 520 60 300 138C180 180 80 176 0 140Z" fill="${t.c2}" fill-opacity="0.45"/><path d="M0 0H900V92C700 176 520 40 300 112C180 150 80 150 0 112Z" fill="${t.c}"/>
      ${p.text(60, 72, p.name, { w: 640, size: 42, fill: t.on, weight: 700 })}${p.logo(730, 120, 120, { bg: t.c2, fg: '#FFFFFF', chip: true, round: true })}${p.text(60, 206, p.tag, { w: 600, size: 25, fill: t.grey })}${person(p, 60, 262, 600, t.c)}${p.contacts(60, 490, 780, { fill: t.ink, icon: t.c, size: 23 }).svg}`,
  },
  {
    id: 'royal', name: 'Royal Frame', group: 'Elegant', font: 'serif', back: 'color', premium: true,
    front: (p, t) => `${bg('#FFFDF8')}<rect x="26" y="26" width="848" height="488" fill="none" stroke="${t.c}" stroke-width="3"/><rect x="38" y="38" width="824" height="464" fill="none" stroke="${t.c2}" stroke-width="1.5"/>
      ${p.logo(400, 62, 100, { bg: t.c, fg: t.on, round: true })}${p.text(450, 218, p.name, { w: 760, size: 48, fill: t.c, weight: 700, align: 'middle' })}${p.text(450, 252, p.tag, { w: 700, size: 23, fill: t.grey, align: 'middle' })}${p.who ? p.text(450, 300, [p.who, p.role].filter(Boolean).join(', '), { w: 700, size: 25, fill: t.ink, weight: 600, align: 'middle' }) : ''}${p.contacts(450, 474, 740, { fill: t.ink, align: 'middle', size: 22 }).svg}`,
  },
  {
    id: 'solid', name: 'Full Colour', group: 'Bold', font: 'sans', back: 'white',
    front: (p, t) => `${bg(t.c)}${p.logo(60, 56, 120, { bg: '#FFFFFF', fg: t.c, chip: true })}${p.text(p.o.logo ? 210 : 60, 110, p.name, { w: p.o.logo ? 630 : 780, size: 48, fill: t.on, weight: 700 })}${p.text(p.o.logo ? 210 : 60, 152, p.tag, { w: 630, size: 25, fill: t.on, opacity: 0.8 })}
      <rect x="60" y="212" width="90" height="5" fill="${t.c2}"/>${person(p, 60, 268, 760, t.on)}${p.contacts(60, 488, 780, { fill: t.on, icon: t.c2 }).svg}`,
  },
  {
    id: 'noir', name: 'Midnight Gold', group: 'Elegant', font: 'serif', back: 'color', premium: true, dark: true,
    front: (p, t) => `${bg(t.c)}<path d="M60 168H840" stroke="#C8A45D" stroke-width="2"/>${p.text(60, 118, p.name, { w: p.o.logo ? 640 : 780, size: 48, fill: '#E9D3A2', weight: 600 })}${p.logo(744, 46, 98, { bg: '#C8A45D', fg: t.c, chip: true, round: true })}
      ${p.text(60, 212, p.tag, { w: 780, size: 24, fill: '#C8A45D' })}${person(p, 60, 272, 760, '#F4EFE6')}${p.contacts(60, 490, 780, { fill: '#F4EFE6', icon: '#C8A45D', size: 23 }).svg}`,
  },
  {
    id: 'poster', name: 'Big Name', group: 'Simple', font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF')}${p.text(56, 126, p.name, { w: 790, size: 90, fill: t.c, weight: 700, min: 44 })}${p.text(58, 170, p.tag, { w: 780, size: 25, fill: t.grey })}<rect x="58" y="198" width="784" height="3" fill="${t.ink}"/>${person(p, 58, 248, 420, t.ink)}${p.contacts(58, 490, 640, { fill: t.ink, size: 23 }).svg}${p.logo(742, 396, 100, { bg: t.c, fg: t.on })}`,
  },
  {
    id: 'scan', name: 'Scan Me', group: 'Simple', font: 'sans', back: 'color',
    front: (p, t) => {
      const code = p.qr(640, 150, 210);
      return `${bg('#FFFFFF')}<rect x="590" y="0" width="310" height="540" fill="${t.soft}"/>${code || p.logo(670, 180, 150, { bg: t.c, fg: t.on })}${code ? p.text(745, 396, p.o.qr === 'upi' ? 'Scan to pay' : 'Scan to save', { w: 260, size: 24, fill: t.c, weight: 600, align: 'middle' }) : ''}
      ${code ? p.logo(56, 52, 90, { bg: t.c, fg: t.on }) : ''}${p.text(56, 204, p.name, { w: 500, size: 44, fill: t.ink, weight: 700 })}${p.text(56, 242, p.tag, { w: 500, size: 23, fill: t.grey })}${person(p, 56, 292, 500, t.c, 'start', 26)}${p.contacts(56, 492, 510, { fill: t.ink, icon: t.c, size: 22 }).svg}`;
    },
  },
  {
    id: 'orb', name: 'Orb', group: 'Pattern', font: 'round', back: 'soft', premium: true,
    front: (p, t) => `${bg('#FFFFFF')}<circle cx="850" cy="60" r="300" fill="${t.c2}" fill-opacity="0.3"/><circle cx="870" cy="40" r="236" fill="${t.c}"/>${p.logo(718, 48, 128, { bg: '#FFFFFF', fg: t.c, chip: true, round: true })}
      ${p.text(60, 120, p.name, { w: 480, size: 46, fill: t.ink, weight: 700 })}${p.text(60, 160, p.tag, { w: 480, size: 24, fill: t.grey })}${person(p, 60, 240, 480, t.c)}${p.contacts(60, 484, 780, { fill: t.ink, icon: t.c }).svg}`,
  },
  {
    id: 'dots', name: 'Dot Grid', group: 'Pattern', font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF')}${Array.from({ length: 70 }, (_, i) => `<circle cx="${606 + (i % 10) * 30}" cy="${330 + Math.floor(i / 10) * 30}" r="5" fill="${i % 4 ? t.c : t.c2}" fill-opacity="${(0.15 + (i % 10) * 0.06).toFixed(2)}"/>`).join('')}
      ${p.logo(734, 54, 110, { bg: t.c, fg: t.on })}${p.text(60, 112, p.name, { w: 640, size: 48, fill: t.c, weight: 700 })}${p.text(60, 154, p.tag, { w: 640, size: 25, fill: t.grey })}${person(p, 60, 236, 640, t.ink)}${p.contacts(60, 484, 560, { fill: t.ink, icon: t.c }).svg}`,
  },
  {
    id: 'tiles', name: 'Tiles', group: 'Pattern', font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF')}${([[0, 0, t.c], [1, 0, t.c2], [0, 1, t.soft], [1, 1, t.c], [0, 2, t.c2], [1, 2, t.soft], [0, 3, t.c], [1, 3, t.c2]] as const).map(([x, y, f]) => `<rect x="${x * 135}" y="${y * 135}" width="135" height="135" fill="${f}"/>`).join('')}
      ${p.text(326, 112, p.name, { w: 400, size: 44, fill: t.ink, weight: 700 })}${p.text(326, 152, p.tag, { w: 400, size: 23, fill: t.grey })}${p.logo(752, 52, 96, { bg: t.c, fg: t.on })}${person(p, 326, 226, 510, t.c)}${p.contacts(326, 486, 530, { fill: t.ink, icon: t.c, size: 23 }).svg}`,
  },
  {
    id: 'bazaar', name: 'Bazaar', group: 'Simple', font: 'sans', back: 'white',
    front: (p, t) => `${bg('#FFFFFF')}<rect x="0" y="0" width="900" height="58" fill="${t.c}"/>${p.o.gstin && p.biz.gstin ? p.text(40, 39, `GSTIN ${p.biz.gstin}`, { w: 400, size: 23, fill: t.on }) : ''}${p.o.phone ? p.text(860, 39, p.biz.phone, { w: 360, size: 24, fill: t.on, weight: 600, align: 'end' }) : ''}
      ${p.logo(40, 88, 110, { bg: t.c, fg: t.on })}${p.text(450, 150, p.name, { w: p.o.logo ? 560 : 800, size: 60, fill: t.c, weight: 700, align: 'middle' })}${p.text(450, 196, p.tag, { w: 560, size: 25, fill: t.ink, align: 'middle' })}<rect x="40" y="228" width="820" height="2" fill="${t.c2}"/>
      ${person(p, 40, 286, 400, t.ink)}${p.contacts(40, 494, 820, { fill: t.ink, icon: t.c, size: 22 }).svg}`,
  },
  {
    id: 'foot', name: 'Colour Foot', group: 'Bold', font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF')}<rect x="0" y="262" width="900" height="278" fill="${t.c}"/><rect x="0" y="254" width="900" height="8" fill="${t.c2}"/>${p.logo(60, 60, 130, { bg: t.c, fg: t.on })}${p.text(p.o.logo ? 222 : 60, 118, p.name, { w: p.o.logo ? 620 : 780, size: 50, fill: t.ink, weight: 700 })}${p.text(p.o.logo ? 222 : 60, 160, p.tag, { w: 620, size: 25, fill: t.grey })}
      ${p.who ? p.text(840, 222, [p.who, p.role].filter(Boolean).join(', '), { w: 600, size: 25, fill: t.c, weight: 600, align: 'end' }) : ''}${p.contacts(60, 500, 780, { fill: t.on, icon: t.on, size: 23 }).svg}`,
  },
  {
    id: 'mono', name: 'Typewriter', group: 'Simple', font: 'mono', back: 'white',
    front: (p, t) => `${bg('#FBFAF7')}${p.text(56, 108, p.name, { w: 660, size: 42, fill: t.ink, weight: 700 })}${p.text(56, 148, p.tag, { w: 660, size: 21, fill: t.c })}${p.logo(748, 56, 96, { bg: t.ink, fg: '#FFFFFF' })}<path d="M56 196H844" stroke="${t.ink}" stroke-width="2" stroke-dasharray="8 7"/>${person(p, 56, 252, 780, t.ink, 'start', 27)}${p.contacts(56, 488, 790, { fill: t.ink, size: 22 }).svg}`,
  },
  {
    id: 'linen', name: 'Linen', group: 'Elegant', font: 'serif', back: 'soft',
    front: (p, t) => `${bg(mix(t.c, '#FFFFFF', 0.92))}${p.logo(60, 60, 104, { bg: t.c, fg: t.on, round: true, chip: true })}${p.text(840, 116, p.name, { w: 620, size: 46, fill: t.c, weight: 600, align: 'end' })}${p.text(840, 156, p.tag, { w: 620, size: 23, fill: t.grey, align: 'end' })}<path d="M540 196H840" stroke="${t.c2}" stroke-width="2"/>${person(p, 840, 246, 620, t.ink, 'end')}${p.contacts(840, 488, 740, { fill: t.ink, align: 'end', size: 23 }).svg}`,
  },
  {
    id: 'arch', name: 'Arch', group: 'Elegant', font: 'serif', back: 'color', premium: true,
    front: (p, t) => `${bg('#FFFFFF')}<path d="M560 540V230A150 150 0 0 1 860 230V540Z" fill="${t.soft}"/><path d="M584 540V236A126 126 0 0 1 836 236V540Z" fill="${t.c}"/>${p.logo(642, 196, 136, { bg: '#FFFFFF', fg: t.c, chip: true, round: true })}
      ${p.text(56, 124, p.name, { w: 480, size: 46, fill: t.c, weight: 600 })}${p.text(56, 164, p.tag, { w: 480, size: 23, fill: t.grey })}${person(p, 56, 236, 480, t.ink)}${p.contacts(56, 486, 490, { fill: t.ink, icon: t.c, size: 22 }).svg}`,
  },
  {
    id: 'peaks', name: 'Peaks', group: 'Pattern', font: 'sans', back: 'color', premium: true,
    front: (p, t) => `${bg('#FFFFFF')}<path d="M520 540L700 300L900 540Z" fill="${t.c2}"/><path d="M640 540L800 220L900 400V540Z" fill="${t.c}"/><path d="M430 540L540 410L640 540Z" fill="${t.soft}"/>
      ${p.logo(60, 54, 104, { bg: t.c, fg: t.on })}${p.text(p.o.logo ? 190 : 60, 104, p.name, { w: 640, size: 46, fill: t.ink, weight: 700 })}${p.text(p.o.logo ? 190 : 60, 144, p.tag, { w: 640, size: 24, fill: t.grey })}${person(p, 60, 234, 560, t.c)}${p.contacts(60, 484, 420, { fill: t.ink, icon: t.c, size: 21 }).svg}`,
  },
  // Tall cards (54 × 90 mm)
  {
    id: 'tall', name: 'Tall Colour', group: 'Tall', vertical: true, font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF', 540, 900)}<path d="M0 0H540V300C400 372 140 372 0 300Z" fill="${t.c}"/>${p.logo(180, 236, 180, { bg: t.c2, fg: t.ink, chip: true, round: true })}${p.text(270, 120, p.tag, { w: 460, size: 25, fill: t.on, align: 'middle' })}
      ${p.text(270, 486, p.name, { w: 470, size: 46, fill: t.ink, weight: 700, align: 'middle' })}${person(p, 270, 546, 460, t.c, 'middle')}${p.contacts(48, 846, 450, { fill: t.ink, icon: t.c, size: 23 }).svg}`,
  },
  {
    id: 'talllight', name: 'Tall Simple', group: 'Tall', vertical: true, font: 'sans', back: 'color',
    front: (p, t) => `${bg('#FFFFFF', 540, 900)}<rect x="0" y="0" width="540" height="14" fill="${t.c}"/>${p.logo(48, 70, 130, { bg: t.c, fg: t.on })}${p.text(48, 284, p.name, { w: 444, size: 48, fill: t.ink, weight: 700 })}${p.text(48, 326, p.tag, { w: 444, size: 24, fill: t.grey })}<rect x="48" y="366" width="70" height="6" fill="${t.c2}"/>${person(p, 48, 436, 444, t.c)}${p.contacts(48, 842, 450, { fill: t.ink, icon: t.c, size: 23 }).svg}`,
  },
  {
    id: 'tallsolid', name: 'Tall Bold', group: 'Tall', vertical: true, font: 'round', back: 'white',
    front: (p, t) => `${bg(t.c, 540, 900)}<circle cx="470" cy="80" r="210" fill="${t.c2}" fill-opacity="0.35"/>${p.logo(48, 64, 140, { bg: '#FFFFFF', fg: t.c, chip: true })}${p.text(48, 320, p.name, { w: 444, size: 50, fill: t.on, weight: 700 })}${p.text(48, 364, p.tag, { w: 444, size: 24, fill: t.on, opacity: 0.8 })}${person(p, 48, 452, 444, t.on)}${p.contacts(48, 846, 450, { fill: t.on, icon: t.on, size: 23 }).svg}`,
  },
  {
    id: 'tallgold', name: 'Tall Classic', group: 'Tall', vertical: true, font: 'serif', back: 'color', premium: true,
    front: (p, t) => `${bg('#FFFDF8', 540, 900)}<rect x="24" y="24" width="492" height="852" fill="none" stroke="${t.c}" stroke-width="3"/><rect x="36" y="36" width="468" height="828" fill="none" stroke="${t.c2}" stroke-width="1.5"/>${p.logo(195, 96, 150, { bg: t.c, fg: t.on, round: true })}${p.text(270, 324, p.name, { w: 420, size: 42, fill: t.c, weight: 700, align: 'middle' })}${p.text(270, 364, p.tag, { w: 420, size: 22, fill: t.grey, align: 'middle' })}<path d="M210 402H330" stroke="${t.c2}" stroke-width="2"/>${person(p, 270, 462, 420, t.ink, 'middle')}${p.contacts(270, 822, 420, { fill: t.ink, align: 'middle', size: 22 }).svg}`,
  },
];

function backSide(p: Pen, t: Tone, def: CardDef) {
  const [w, h] = def.vertical ? [540, 900] : [900, 540];
  const paper = def.back === 'color' ? t.c : def.back === 'soft' ? t.soft : '#FFFFFF';
  const ink = def.back === 'color' ? (def.dark ? '#E9D3A2' : t.on) : t.c;
  const mid = { bg: def.back === 'color' ? '#FFFFFF' : t.c, fg: def.back === 'color' ? t.c : t.on, chip: def.back !== 'white' };
  const rule = `<rect x="0" y="${h - 12}" width="${w}" height="12" fill="${def.dark ? '#C8A45D' : t.c2}"/>`;
  const code = p.qr(def.vertical ? 140 : 560, def.vertical ? 470 : 130, def.vertical ? 260 : 250);
  const label = p.o.qr === 'upi' ? 'Scan to pay' : 'Scan to save our number';
  if (code && def.vertical) return `${bg(paper, w, h)}${rule}${p.logo(190, 110, 160, mid)}${p.text(270, 350, p.name, { w: 440, size: 40, fill: ink, weight: 700, align: 'middle' })}${p.text(270, 392, p.tag, { w: 440, size: 23, fill: ink, align: 'middle', opacity: 0.8 })}${code}${p.text(270, 780, label, { w: 440, size: 25, fill: ink, align: 'middle' })}`;
  if (code) return `${bg(paper, w, h)}${rule}${p.logo(200, 118, 150, mid)}${p.text(275, 336, p.name, { w: 450, size: 40, fill: ink, weight: 700, align: 'middle' })}${p.text(275, 378, p.tag, { w: 450, size: 23, fill: ink, align: 'middle', opacity: 0.8 })}${code}${p.text(685, 426, label, { w: 380, size: 24, fill: ink, align: 'middle' })}`;
  return `${bg(paper, w, h)}${rule}${p.logo(w / 2 - 90, h / 2 - 160, 180, mid)}${p.text(w / 2, h / 2 + 90, p.name, { w: w - 100, size: 50, fill: ink, weight: 700, align: 'middle' })}${p.text(w / 2, h / 2 + 134, p.tag, { w: w - 100, size: 26, fill: ink, align: 'middle', opacity: 0.8 })}`;
}

export const CARD_TEMPLATES = CARDS;
export const getCard = (id: string) => CARDS.find((c) => c.id === id) ?? CARDS[0];

/** The card's colours: the user's own pick, else the logo, else the business colour. */
export function cardColor(biz: Business, o: CardOptions) {
  return o.color || logoColors(biz.logo_colors).slice(0, 2).join('|') || biz.color || '#1D2D3D';
}

function tone(biz: Business, o: CardOptions, def: CardDef): Tone {
  const [a, b] = cardColor(biz, o).split('|');
  const c = deepen(isHex(a) ? a : '#1D2D3D', def.dark ? 13 : undefined);
  return { c, c2: b && isHex(b) ? b : partner(c), on: inkOn(c), soft: mix(c, '#FFFFFF', 0.88), ink: '#1D1F24', grey: '#6B6D75' };
}

export function cardSvg(biz: Business, options: CardOptions, side: 'front' | 'back', target: CardTarget, lying = false) {
  const def = getCard(options.template);
  const p = pen(biz, options, target, def.font);
  const t = tone(biz, options, def);
  const [w, h] = def.vertical ? [540, 900] : [900, 540];
  const body = side === 'front' ? def.front(p, t) : backSide(p, t, def);
  if (lying && def.vertical) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 540" width="100%" height="100%"><g transform="translate(900 0) rotate(90)">${body}</g></svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">${body}</svg>`;
}

const doc = (css: string, body: string) => `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><style>*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0}svg{display:block}${css}</style></head><body>${body}</body></html>`;

/** Two pages, front and back, at the real card size. The drawing is trimmed by 0.2 mm at top and bottom, because rounding up would add an empty page. */
export function cardPdf(biz: Business, o: CardOptions) {
  const v = getCard(o.template).vertical;
  const [w, h] = v ? ['54mm', '89.6mm'] : ['90mm', '53.6mm'];
  const side = (s: 'front' | 'back') => `<div class="p">${cardSvg(biz, o, s, 'html').replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')}</div>`;
  return {
    html: doc(`@page{size:${w} ${h};margin:0}.p{width:${w};height:${h};overflow:hidden}.p+.p{page-break-before:always}`, side('front') + side('back')),
    size: v ? { width: 153, height: 255 } : { width: 255, height: 153 },
  };
}

/** Ten cards on an A4 sheet with cutting marks: page 1 fronts, page 2 backs. */
export function cardSheet(biz: Business, o: CardOptions) {
  // Tall cards lie on their side, so the same 2 × 5 grid and cutting marks work for both.
  const cells = (s: 'front' | 'back') => {
    const card = cardSvg(biz, o, s, 'html', true);
    return Array.from({ length: 10 }, (_, i) => `<div class="c" style="left:${15 + (i % 2) * 90}mm;top:${13.5 + Math.floor(i / 2) * 54}mm">${card}</div>`).join('');
  };
  const marks = [0, 1, 2].map((i) => `<i style="left:${15 + i * 90}mm;top:6mm;height:6mm;width:.2mm"></i><i style="left:${15 + i * 90}mm;bottom:6mm;height:6mm;width:.2mm"></i>`).join('') + [0, 1, 2, 3, 4, 5].map((i) => `<i style="top:${13.5 + i * 54}mm;left:6mm;width:6mm;height:.2mm"></i><i style="top:${13.5 + i * 54}mm;right:6mm;width:6mm;height:.2mm"></i>`).join('');
  const sheet = (s: 'front' | 'back') => `<div class="s">${cells(s)}${marks}</div>`;
  return {
    html: doc('@page{size:210mm 297mm;margin:0}.s{position:relative;width:210mm;height:296.6mm;overflow:hidden}.s+.s{page-break-before:always}.c{position:absolute;width:90mm;height:54mm;overflow:hidden}i{position:absolute;background:#999}', sheet('front') + sheet('back')),
    size: { width: 595, height: 842 },
  };
}
