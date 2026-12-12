import type { RenderCtx } from './shared';

export type SizeId = 'A4' | 'A4L' | 'A5' | 'A5L' | 'T112' | 'T80' | 'T58';

/** css: page width/height (a hair short where rounding to points would spill onto an empty second page); px: width the phone preview should lay out at; pt: size handed to the printer. */
export const SIZES: Record<SizeId, { label: string; css: [string, string]; px: number; pt: [number, number]; roll?: boolean }> = {
  A4: { label: 'A4 page', css: ['210mm', '297mm'], px: 794, pt: [595, 842] },
  A4L: { label: 'A4 sideways', css: ['297mm', '209mm'], px: 1123, pt: [842, 595] },
  A5: { label: 'A5 page', css: ['148mm', '209mm'], px: 560, pt: [420, 595] },
  A5L: { label: 'A5 sideways', css: ['210mm', '148mm'], px: 794, pt: [595, 420] },
  T112: { label: '4 inch roll', css: ['104mm', 'auto'], px: 460, pt: [295, 0], roll: true },
  T80: { label: '3 inch roll', css: ['80mm', 'auto'], px: 400, pt: [227, 0], roll: true },
  T58: { label: '2 inch roll', css: ['58mm', 'auto'], px: 320, pt: [164, 0], roll: true },
};

export const GROUPS = ['Modern', 'Bold', 'Minimal', 'Elegant', 'Classic', 'GST detail', 'Half page', 'Thermal'] as const;
export type Group = (typeof GROUPS)[number];

/** The parts a design is made of. The same description drives the page and its small picture in the picker. */
export interface Look {
  head: 'row' | 'band' | 'center' | 'diagonal' | 'circle' | 'rail' | 'boxed' | 'total' | 'twotone' | 'stripes' | 'letterhead' | 'tab' | 'dots' | 'ribbon' | 'blocks' | 'frame';
  table: 'lined' | 'zebra' | 'grid' | 'solid' | 'minimal' | 'pill' | 'gst';
  total: 'plain' | 'block' | 'outline' | 'bar' | 'soft';
  party: 'plain' | 'cards' | 'boxed' | 'strip' | 'edge';
  font: 'sans' | 'serif' | 'mono' | 'round';
  /** Totals on the left, notes on the right. */
  flip?: boolean;
}

export interface TemplateDef {
  id: string;
  name: string;
  blurb: string;
  premium?: boolean;
  size: SizeId;
  group: Group;
  palettes: string[];
  /** Uses two colours ("main|accent"). */
  duo?: boolean;
  /** Needs a very dark main colour. */
  dark?: boolean;
  look?: Look;
  /** Receipt rolls: each item takes one row of columns instead of two lines. */
  columns?: boolean;
  render: (ctx: RenderCtx) => string;
}
