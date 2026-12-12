import { View } from 'react-native';
import { WebView } from 'react-native-webview';

// Reads the main colours out of a logo. The picture is drawn on a small off-screen canvas, so no extra
// native module is needed and nothing leaves the phone.
const page = (src: string) => `<!doctype html><html><body><script>
const done = (c, l) => window.ReactNativeWebView.postMessage(JSON.stringify({ colors: c, logo: l || '' }));
const img = new Image();
img.onerror = () => done([]);
img.onload = () => {
  try {
    const n = 72, cv = document.createElement('canvas'); cv.width = n; cv.height = n;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data, bins = {};
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const r = d[i], gr = d[i + 1], b = d[i + 2], hi = Math.max(r, gr, b), lo = Math.min(r, gr, b);
      const sat = hi ? (hi - lo) / hi : 0;
      if (lo > 232) continue;                      // paper white
      const grey = sat < 0.16, k = grey ? 'k' + (hi >> 6) : (r >> 5) + '-' + (gr >> 5) + '-' + (b >> 5);
      const x = bins[k] || (bins[k] = { r: 0, g: 0, b: 0, n: 0, w: 0 });
      x.r += r; x.g += gr; x.b += b; x.n++; x.w += grey ? 0.25 : 0.5 + sat;  // real colours beat greys
    }
    // A phone photo is far bigger than a logo ever prints. Keep a small copy, see-through parts included.
    const f = Math.min(1, 480 / Math.max(img.width, img.height)), sm = document.createElement('canvas');
    sm.width = Math.round(img.width * f); sm.height = Math.round(img.height * f);
    sm.getContext('2d').drawImage(img, 0, 0, sm.width, sm.height);
    let clear = false;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { clear = true; break; }
    const small = clear ? sm.toDataURL('image/png') : sm.toDataURL('image/jpeg', 0.9);
    const list = Object.values(bins).sort((a, b) => b.w - a.w).map((x) => ({ c: [x.r / x.n, x.g / x.n, x.b / x.n], w: x.w }));
    const out = [];
    for (const x of list) {
      if (out.length && x.w < list[0].w * 0.04) break;
      if (out.every((o) => Math.hypot(o[0] - x.c[0], o[1] - x.c[1], o[2] - x.c[2]) > 70)) out.push(x.c);
      if (out.length === 4) break;
    }
    done(out.map((c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()), small);
  } catch (e) { done([]); }
};
img.src = ${JSON.stringify(src)};
</script></body></html>`;

export interface LogoResult { colors: string[]; /** Smaller copy of the picture, or '' when it could not be read. */ logo: string }

export function LogoPalette({ logo, onDone }: { logo: string; onDone: (r: LogoResult) => void }) {
  return (
    <View style={{ position: 'absolute', width: 2, height: 2, opacity: 0 }} pointerEvents="none">
      <WebView
        key={`${logo.length}-${logo.slice(-24)}`}
        originWhitelist={['*']}
        source={{ html: page(logo) }}
        onMessage={(ev) => {
          try {
            onDone(JSON.parse(ev.nativeEvent.data));
          } catch {
            onDone({ colors: [], logo: '' });
          }
        }}
      />
    </View>
  );
}
