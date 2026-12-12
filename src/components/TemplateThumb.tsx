// Tiny schematic drawing of each invoice design, so the picker shows the layout at a glance
// without rendering a WebView for each one.
import { memo } from 'react';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import type { Look, TemplateDef } from '@/templates';

const W = 64;
const H = 86;
const GREY = '#D9DEE5';
const SOFT = '#EEF1F5';

function lines(x: number, y: number, widths: number[], gap = 5, h = 2.4, color = GREY) {
  return widths.map((w, i) => <Rect key={`${x}-${y}-${i}`} x={x} y={y + i * gap} width={w} height={h} rx={1.2} fill={color} />);
}

function table(x: number, y: number, w: number, rows = 4) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={5} rx={1} fill={SOFT} />
      {Array.from({ length: rows }).map((_, i) => (
        <G key={i}>
          <Rect x={x + 2} y={y + 9 + i * 6} width={w * 0.45} height={2.2} rx={1} fill={GREY} />
          <Rect x={x + w - 12} y={y + 9 + i * 6} width={10} height={2.2} rx={1} fill={GREY} />
        </G>
      ))}
    </G>
  );
}

/** Header shapes of the pages built from a "look" (src/templates/bills.ts). */
function headArt(look: Look, w: number, c: string, c2: string) {
  const white = 'rgba(255,255,255,0.85)';
  const name = (x: number, y: number, color = c) => lines(x, y, [18, 12], 4.5, 2.4, color);
  const logo = (x: number, y: number, color = c) => <Rect x={x} y={y} width={8} height={8} rx={2} fill={color} />;
  switch (look.head) {
    case 'band':
      return <><Rect x={0} y={0} width={w} height={20} fill={c} />{logo(6, 6, white)}{name(17, 7, white)}<Rect x={w - 18} y={7} width={12} height={3} rx={1} fill={white} /></>;
    case 'center':
      return <>{logo(w / 2 - 4, 4)}{lines(w / 2 - 12, 15, [24], 4, 2.4, c)}<Line x1={6} x2={w - 6} y1={22} y2={22} stroke={c} strokeWidth={0.8} /></>;
    case 'diagonal':
      return <><Path d={`M${w} 0V17L${w - 30} 0Z`} fill={c2} /><Path d={`M${w} 0V12H${w - 22}L${w - 31} 0Z`} fill={c} />{logo(6, 6)}{name(17, 7)}</>;
    case 'circle':
      return <><Circle cx={w - 3} cy={1} r={21} fill={c2} opacity={0.4} /><Circle cx={w - 2} cy={-2} r={18} fill={c} />{logo(6, 6)}{name(17, 7)}</>;
    case 'rail':
      return <><Rect x={0} y={0} width={3.5} height={H} fill={c} />{logo(8, 6)}{name(19, 7)}<Rect x={w - 18} y={7} width={12} height={3} rx={1} fill={c} /></>;
    case 'boxed':
      return <><Rect x={6} y={4} width={w - 12} height={20} fill="none" stroke={c} strokeWidth={0.8} /><Rect x={6} y={4} width={w - 12} height={4.5} fill={c} opacity={0.25} />{logo(9, 12)}{name(20, 13)}</>;
    case 'total':
      return <>{lines(6, 5, [16], 4, 2.4, GREY)}<Rect x={6} y={13} width={30} height={7} rx={1} fill={c} /></>;
    case 'twotone':
      return <><Rect x={0} y={0} width={w} height={20} fill={c} opacity={0.14} /><Rect x={w * 0.6} y={0} width={w * 0.4} height={20} fill={c} />{logo(5, 6)}{lines(16, 7, [16, 10], 4.5, 2.4, c)}<Rect x={w * 0.67} y={8} width={14} height={3} rx={1} fill={white} /></>;
    case 'stripes':
      return <><Rect x={0} y={0} width={w} height={2.6} fill={c} /><Rect x={0} y={3.4} width={w} height={1.4} fill={c} opacity={0.5} /><Rect x={0} y={5.6} width={w} height={0.8} fill={c2} />{logo(6, 10)}{name(17, 11)}</>;
    case 'letterhead':
      return <><Rect x={5} y={4} width={w - 10} height={15} fill="none" stroke={GREY} strokeWidth={0.8} strokeDasharray="2 2" /><Rect x={w / 2 - 8} y={21} width={16} height={2.4} rx={1} fill={c} /></>;
    case 'tab':
      return <><Path d="M6 0H26V6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z" fill={c} />{logo(6, 12)}{name(17, 13)}</>;
    case 'dots':
      return <>{Array.from({ length: 15 }, (_, i) => <Circle key={i} cx={w - 22 + (i % 5) * 4.5} cy={4 + Math.floor(i / 5) * 4.5} r={1} fill={i % 3 ? c : c2} />)}{logo(6, 6)}{name(17, 7)}</>;
    case 'ribbon':
      return <>{logo(6, 4)}{name(17, 5)}<Path d={`M${w} 16H11a3.500 3.500 0 0 0 0 7H${w}Z`} fill={c} /></>;
    case 'blocks':
      return <>{([[0, 0, c], [1, 0, c2], [2, 0, GREY], [1, 1, c], [2, 1, c2], [2, 2, c]] as const).map(([x, y, f]) => <Rect key={`${x}${y}`} x={w - 18 + x * 6} y={y * 6} width={6} height={6} fill={f} />)}{logo(6, 6)}{name(17, 7)}</>;
    case 'frame':
      return <><Rect x={3} y={3} width={w - 6} height={H - 6} fill="none" stroke={c} strokeWidth={0.8} /><Rect x={5} y={5} width={w - 10} height={H - 10} fill="none" stroke={c2} strokeWidth={0.6} /><Circle cx={w / 2} cy={12} r={4} fill={c} />{lines(w / 2 - 10, 19, [20], 4, 2.2, c)}</>;
    default:
      return <>{logo(6, 6)}{name(17, 7)}<Rect x={w - 18} y={7} width={12} height={3} rx={1} fill={c} /></>;
  }
}

function lookBody(look: Look, w: number, h: number, c: string, c2: string) {
  const x = look.head === 'rail' ? 8 : look.head === 'frame' ? 9 : 6;
  const tw = w - x - (look.head === 'frame' ? 9 : 6);
  const top = look.party === 'cards' || look.party === 'boxed' ? 38 : 35;
  const filled = look.table === 'solid' || look.table === 'zebra' || look.table === 'gst';
  const cols = look.table === 'gst' ? [0.4, 0.55, 0.7, 0.84] : [0.5, 0.78];
  const rowH = h > 70 ? 6 : 4.6;
  const grid = look.table === 'grid' || look.table === 'gst';
  return (
    <>
      {headArt(look, w, c, c2)}
      {look.party === 'cards' ? <><Rect x={x} y={26} width={tw / 2 - 1.5} height={9} rx={2} fill={c} opacity={0.12} /><Rect x={x + tw / 2 + 1.5} y={26} width={tw / 2 - 1.5} height={9} rx={2} fill={c} opacity={0.12} /></>
        : look.party === 'boxed' ? <><Rect x={x} y={26} width={tw} height={9} fill="none" stroke={c} strokeWidth={0.7} /><Line x1={x + tw / 2} x2={x + tw / 2} y1={26} y2={35} stroke={c} strokeWidth={0.7} /></>
          : <>{look.party === 'edge' ? <Rect x={x} y={26} width={1.4} height={7} fill={c} /> : null}{lines(x + (look.party === 'edge' ? 3 : 0), 27, [14, 10], 4, 2)}{lines(x + tw - 14, 27, [14, 14], 4, 2)}</>}
      <Rect x={x} y={top} width={tw} height={4.5} rx={grid ? 0 : 1} fill={filled ? c : SOFT} />
      {[0, 1, 2, 3].map((i) => {
        const y = top + 5.5 + i * rowH;
        return (
          <G key={i}>
            {look.table === 'pill' || (look.table === 'zebra' && i % 2) ? <Rect x={x} y={y} width={tw} height={rowH - 1} rx={look.table === 'pill' ? 1.5 : 0} fill={c} opacity={0.12} /> : null}
            {look.table === 'lined' || look.table === 'solid' || grid ? <Line x1={x} x2={x + tw} y1={y + rowH - 0.5} y2={y + rowH - 0.5} stroke={GREY} strokeWidth={0.5} /> : null}
            <Rect x={x + 2} y={y + 1.4} width={tw * 0.3} height={1.8} rx={0.9} fill={GREY} />
            <Rect x={x + tw - 9} y={y + 1.4} width={8} height={1.8} rx={0.9} fill={GREY} />
          </G>
        );
      })}
      {grid ? <>{cols.map((f) => <Line key={f} x1={x + tw * f} x2={x + tw * f} y1={top} y2={top + 5.5 + 4 * rowH} stroke={c} strokeWidth={0.5} />)}<Rect x={x} y={top} width={tw} height={5.5 + 4 * rowH} fill="none" stroke={c} strokeWidth={0.6} /></> : null}
      {look.total === 'bar' ? <Rect x={x} y={h - 14} width={tw} height={6} fill={c} />
        : look.total === 'plain' ? <Rect x={x + tw - 20} y={h - 13} width={20} height={3.4} rx={1} fill={c} />
          : <Rect x={x + tw - 22} y={h - 15} width={22} height={7} rx={look.total === 'soft' ? 2 : 0} fill={c} opacity={look.total === 'soft' ? 0.25 : 1} {...(look.total === 'outline' ? { fill: 'none', stroke: c, strokeWidth: 0.8 } : null)} />}
    </>
  );
}

/** Receipt rolls: the narrower the paper, the narrower the strip. */
function Roll({ tpl }: { tpl: TemplateDef }) {
  const w = { T58: 26, T80: 34, T112: 44 }[tpl.size as 'T58'] ?? 34;
  const x = (W - w) / 2;
  const n = Math.round(w / 2.7);
  const step = w / n;
  const teeth = Array.from({ length: n }, (_, i) => `l${-step / 2} 3 l${-step / 2} -3`).join(' ');
  const dark = tpl.id.includes('bold');
  const token = tpl.id.includes('token') || tpl.id.includes('cafe');
  const table = /counter|gst|classic|table|wide/.test(tpl.id);
  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Path d={`M${x} 4 H${x + w} V${H - 8} ${teeth} Z`} fill="#fff" stroke={GREY} strokeWidth={0.7} />
      <Circle cx={W / 2} cy={10} r={2.6} fill="#111" />
      {lines(W / 2 - w * 0.3, 15, [w * 0.6], 4, 2.2, '#111')}
      {dark ? <Rect x={x + 3} y={20.5} width={w - 6} height={4.5} fill="#111" /> : token ? <Rect x={W / 2 - 7} y={20.5} width={14} height={5} rx={1} fill="#111" /> : <Line x1={x + 3} x2={x + w - 3} y1={22} y2={22} stroke="#111" strokeWidth={0.6} strokeDasharray="2 1.5" />}
      {[0, 1, 2, 3, 4].map((i) => (
        <G key={i}>
          <Rect x={x + 3} y={29 + i * 5.5} width={w * 0.36} height={1.8} rx={0.9} fill={GREY} />
          {table ? <Rect x={x + w * 0.54} y={29 + i * 5.5} width={w * 0.1} height={1.8} rx={0.9} fill={GREY} /> : null}
          <Rect x={x + w - 3 - w * 0.2} y={29 + i * 5.5} width={w * 0.2} height={1.8} rx={0.9} fill={GREY} />
        </G>
      ))}
      {dark ? <Rect x={x + 3} y={58} width={w - 6} height={5} fill="#111" /> : <Rect x={x + w - 3 - w * 0.42} y={59} width={w * 0.42} height={3.4} rx={1} fill="#111" />}
      <Rect x={W / 2 - 4} y={66} width={8} height={8} fill="none" stroke="#111" strokeWidth={1.4} strokeDasharray="2 1" />
    </Svg>
  );
}

export const TemplateThumb = memo(function TemplateThumb({ tpl, color }: { tpl: TemplateDef; color: string }) {
  const id = tpl.id;
  const [c, c2 = c] = color.split('|');
  if (tpl.group === 'Thermal') return <Roll tpl={tpl} />;
  if (tpl.look) {
    const wide = tpl.size === 'A4L' || tpl.size === 'A5L';
    const half = tpl.size === 'A5';
    // Half-page designs are drawn smaller, so paper size can be judged at a glance.
    const s = wide ? (tpl.size === 'A5L' ? 0.74 : 0.8) : half ? 0.78 : 1;
    const vw = wide ? 84 : W;
    const vh = wide ? 66 : H;
    return (
      <Svg width={(wide ? 78 : W) * s} height={(wide ? 62 : H) * s} viewBox={`0 0 ${vw} ${vh}`}>
        <Rect x={0} y={0} width={vw} height={vh} rx={2} fill="#fff" />
        {lookBody(tpl.look, vw, vh, c, c2)}
      </Svg>
    );
  }
  let body: React.ReactNode;
  switch (id) {
    case 'noir':
      body = (
        <>
          <Rect x={0} y={0} width={W} height={24} fill={c} />
          <Line x1={6} x2={W - 6} y1={20} y2={20} stroke="#D7A93F" strokeWidth={0.8} />
          {lines(6, 7, [22, 14], 5, 2.6, 'rgba(255,255,255,0.75)')}
          <Rect x={W - 20} y={7} width={14} height={4} rx={1} fill="#D7A93F" />
          {table(6, 30, W - 12)}
          <Rect x={W - 28} y={H - 14} width={22} height={7} rx={1.5} fill={c} />
        </>
      );
      break;
    case 'atelier':
      body = (
        <>
          <Circle cx={W / 2} cy={13} r={7} fill="none" stroke={c} strokeWidth={1.4} />
          <Rect x={W / 2 - 2.5} y={10} width={5} height={6} rx={1} fill={c} />
          {lines(W / 2 - 13, 24, [26], 5, 2.4, c)}
          {lines(W / 2 - 9, 29, [18], 5, 2, GREY)}
          {table(6, 37, W - 12)}
          <Line x1={W / 2 - 10} x2={W / 2 + 10} y1={H - 8} y2={H - 8} stroke={c} strokeWidth={1.2} />
        </>
      );
      break;
    case 'ledger':
      body = (
        <>
          <Rect x={4} y={4} width={W - 8} height={H - 8} fill="none" stroke={c} strokeWidth={0.9} />
          <Line x1={4} x2={W - 4} y1={18} y2={18} stroke={c} strokeWidth={0.9} />
          <Line x1={W / 2} x2={W / 2} y1={18} y2={34} stroke={c} strokeWidth={0.7} />
          <Line x1={4} x2={W - 4} y1={34} y2={34} stroke={c} strokeWidth={0.9} />
          {lines(8, 9, [24], 4, 3, c)}
          {lines(8, 22, [18, 12], 5)}
          {lines(W / 2 + 4, 22, [16, 10], 5)}
          {[0, 1, 2, 3, 4].map((i) => (
            <Line key={i} x1={4} x2={W - 4} y1={42 + i * 7} y2={42 + i * 7} stroke={GREY} strokeWidth={0.6} />
          ))}
          <Line x1={W - 18} x2={W - 18} y1={34} y2={70} stroke={GREY} strokeWidth={0.6} />
          <Rect x={W - 26} y={H - 14} width={20} height={6} fill={c} opacity={0.18} />
        </>
      );
      break;
    case 'split':
      body = (
        <>
          <Rect x={0} y={0} width={20} height={H} fill={c} />
          <Rect x={5} y={7} width={10} height={10} rx={2} fill="rgba(255,255,255,0.85)" />
          {lines(4, 24, [12, 9, 11], 5, 2, 'rgba(255,255,255,0.6)')}
          {lines(26, 8, [24, 16], 5, 2.6, c)}
          {table(26, 24, W - 31)}
          <Rect x={W - 22} y={H - 14} width={17} height={7} rx={1.5} fill={c} />
        </>
      );
      break;
    case 'wave':
      body = (
        <>
          <Path d={`M0 0 H${W} V16 C${W * 0.7} 26 ${W * 0.35} 8 0 20 Z`} fill={c} />
          <Path d={`M0 0 H${W} V10 C${W * 0.7} 18 ${W * 0.35} 4 0 12 Z`} fill={c2} opacity={0.65} />
          {lines(6, 5, [20], 4, 2.6, 'rgba(255,255,255,0.85)')}
          {table(6, 28, W - 12)}
          <Path d={`M0 ${H} H${W} V${H - 8} C${W * 0.6} ${H - 2} ${W * 0.3} ${H - 12} 0 ${H - 6} Z`} fill={c2} />
        </>
      );
      break;
    case 'swiss':
      body = (
        <>
          <Rect x={6} y={6} width={4} height={18} fill={c} />
          {lines(14, 7, [30, 18], 6, 3.4, '#1D1F20')}
          {table(6, 30, W - 12, 3)}
          <Rect x={6} y={H - 22} width={W - 12} height={14} fill={c} />
          <Rect x={W - 30} y={H - 18} width={20} height={6} rx={1} fill="#fff" />
        </>
      );
      break;
    default: // meridian
      body = (
        <>
          <Rect x={0} y={0} width={W} height={3} fill={c} />
          <Rect x={6} y={9} width={9} height={9} rx={2.5} fill={c} opacity={0.9} />
          {lines(19, 10, [18, 12], 4.5)}
          {lines(W - 22, 10, [16], 4, 3, c)}
          <Rect x={6} y={24} width={W - 12} height={9} rx={2} fill={SOFT} />
          {table(6, 38, W - 12)}
          <Rect x={W - 30} y={H - 15} width={24} height={8} rx={2} fill={c} opacity={0.14} />
          <Rect x={W - 26} y={H - 12} width={16} height={2.6} rx={1} fill={c} />
        </>
      );
  }
  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Rect x={0} y={0} width={W} height={H} rx={2} fill="#fff" />
      {body}
    </Svg>
  );
});
