// 扫描 index.html 中用到的类名，生成一份精简的 Tailwind 兼容 CSS（无需联网）
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');

const classes = new Set();
for (const m of html.matchAll(/class\s*=\s*"([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && classes.add(c));
for (const m of html.matchAll(/classList\.(?:add|remove|toggle)\(\s*'([^']+)'/g)) classes.add(m[1]);
// JS 中出现的关键类名（含动态传参形式）
for (const m of html.matchAll(/['"`]((?:bg|text|border|from|to|shadow|rounded)-(?:tomato|stone|amber|emerald|red|white|black)-?[\w\d\[\]#/.%()']*)['"`]/g)) classes.add(m[1]);

const COLORS = {
  tomato: { 50: '#FFEBEE', 100: '#FFCDD2', 500: '#E53935', 600: '#D32F2F', 700: '#C62828' },
  stone: { 50: '#FAFAF9', 100: '#F5F5F4', 200: '#E7E5E4', 300: '#D6D3D1', 400: '#A8A29E', 500: '#78716C', 600: '#57534E', 700: '#44403C', 800: '#292524', 900: '#1C1917' },
  amber: { 50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D', 700: '#B45309', 800: '#92400E' },
  emerald: { 50: '#ECFDF5', 100: '#D1FAE5', 500: '#10B981', 600: '#059669', 700: '#047857' },
  red: { 50: '#FEF2F2', 100: '#FEE2E2', 200: '#FECACA', 600: '#DC2626' },
  white: '#FFFFFF', black: '#000000', transparent: 'transparent',
};
const SPACE = { 0: '0px', 0.5: '2px', 1: '4px', 1.5: '6px', 2: '8px', 2.5: '10px', 3: '12px', 3.5: '14px', 4: '16px', 5: '20px', 6: '24px', 8: '32px', 10: '40px', 12: '48px', 16: '64px', 20: '80px' };
const FONT_SIZE = { '10px': ['10px', '1.4'], '11px': ['11px', '1.4'], xs: ['12px', '1.33'], sm: ['14px', '1.43'], base: ['16px', '1.5'], lg: ['18px', '1.56'], xl: ['20px', '1.5'], '2xl': ['24px', '1.33'], '3xl': ['30px', '1.2'], '5xl': ['48px', '1'] };
const FONT_WEIGHT = { medium: '500', semibold: '600', bold: '700', extrabold: '800', black: '900' };
const RADIUS = { none: '0px', sm: '2px', DEFAULT: '4px', md: '6px', lg: '8px', xl: '12px', '2xl': '16px', '3xl': '24px', full: '9999px' };
const SHADOW = {
  '2xs': '0 1px 0 rgb(0 0 0 / 0.05)',
  xs: '0 1px 2px rgb(0 0 0 / 0.05)',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  'tomato-500/25': '0 10px 15px -3px rgb(229 57 53 / 0.25)',
};

function colorValue(c, o) {
  if (c == null) return null;
  if (typeof c === 'string') return c.startsWith('#') ? (o == null ? c : hexAlpha(c, o)) : c;
  return null;
}
function hexAlpha(hex, o) {
  const h = hex.length === 4 ? '#' + [...hex.slice(1)].map((x) => x + x).join('') : hex;
  const n = parseInt(h.slice(1), 16);
  return `rgb(${n >> 16 & 255} ${n >> 8 & 255} ${n & 255} / ${o / 100})`;
}
function lookupColor(key) {
  if (key.startsWith('#')) return colorValue(key);
  const named = key.match(/^([a-z]+)-(\d{2,3})(?:\/(\d+))?$/);
  if (named && COLORS[named[1]] && COLORS[named[1]][named[2]] != null) return colorValue(COLORS[named[1]][named[2]], named[3] ? +named[3] : null);
  if (key.startsWith('[#')) return key;
  const [n, o] = key.split('/');
  const c = COLORS[n];
  if (typeof c === 'string') return colorValue(c, o);
  if (c && (!o || c[o])) return colorValue(c[o == null ? 500 : o]);
  return null;
}
const sp = (v) => (SPACE[v] != null ? SPACE[v] : String(v).endsWith('px') || String(v).endsWith('rem') ? v : v + 'px');

function compileOne(raw) {
  const name = raw.replace(/\\/g, '');
  let m;
  if (name === 'hidden') return 'display:none';
  if (name === 'relative') return 'position:relative';
  if (name === 'absolute') return 'position:absolute';
  if (name === 'sticky') return 'position:sticky';
  if (name === 'inset-0') return 'inset:0px';
  if (name === 'inset-x-0') return 'left:0px;right:0px';
  if (name === 'flex') return 'display:flex';
  if (name === 'inline-flex') return 'display:inline-flex';
  if (name === 'flex-col') return 'flex-direction:column';
  if (name === 'flex-1') return 'flex:1 1 0%';
  if (name === 'flex-wrap') return 'flex-wrap:wrap';
  if (name === 'shrink-0') return 'flex-shrink:0';
  if ((m = name.match(/^w-(\d+(?:\.\d+)?)$/))) return `width:${sp(m[1])}`;
  if ((m = name.match(/^h-(\d+(?:\.\d+)?)$/))) return `height:${sp(m[1])}`;
  if (name === 'w-full') return 'width:100%';
  if (name === 'h-full') return 'height:100%';
  if (name === 'w-px') return 'width:1px';
  if (name === 'w-1/2') return 'width:50%';
  if (name === 'max-w-lg') return 'max-width:32rem';
  if (name === 'max-w-sm') return 'max-width:24rem';
  if (name === 'max-w-xs') return 'max-width:20rem';
  if ((m = name.match(/^max-w-\[([^\]]+)\]$/))) return `max-width:${m[1]}`;
  if ((m = name.match(/^max-h-\[([^\]]+)\]$/))) return `max-height:${m[1]}`;
  if (name === 'max-h-64') return 'max-height:16rem';
  if ((m = name.match(/^top-(\d+(?:\.\d+)?)$/))) return `top:${sp(m[1])}`;
  if ((m = name.match(/^bottom-(\d+(?:\.\d+)?)$/))) return `bottom:${sp(m[1])}`;
  if ((m = name.match(/^z-(\d+)$/))) return `z-index:${m[1]}`;
  const S = (n) => (SPACE[n] != null ? SPACE[n] : n.includes('.') ? n * 4 + 'px' : n + 'px');
  if (name === 'antialiased') return '-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale';
  if (name === 'select-none') return '-webkit-user-select:none;user-select:none';
  if (name === 'block') return 'display:block';
  if (name === 'inline-block') return 'display:inline-block';
  if (name === 'grid') return 'display:grid';
  if ((m = name.match(/^grid-cols-(\d+)$/))) return `grid-template-columns:repeat(${m[1]},minmax(0,1fr))`;
  if (name === 'fixed') return 'position:fixed';
  if (name === 'transform') return 'transform:var(--tw-transform,translate(0,0))';
  if (name === 'fill-current') return 'fill:currentColor';
  if (name === 'whitespace-nowrap') return 'white-space:nowrap';
  if ((m = name.match(/^p-(\d+(?:\.\d+)?)$/))) return `padding:${sp(m[1])}`;
  if ((m = name.match(/^border-\[([^\]]+)\]$/))) return `border-color:${m[1]}`;
  if (name === 'justify-around') return 'justify-content:space-around';
  if (name === 'justify-end') return 'justify-content:flex-end';
  if (name === 'leading-tight') return 'line-height:1.25';
  if (name === 'leading-relaxed') return 'line-height:1.625';
  if (name === 'tracking-wider') return 'letter-spacing:0.05em';
  if (name === 'backdrop-blur-md') return 'backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)';
  if (name === 'backdrop-blur-xs') return 'backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)';
  if ((m = name.match(/^space-x-(\d+(?:\.\d+)?)$/))) return `--tw-space-x-reverse:0;margin-right:calc(${S(m[1])} * var(--tw-space-x-reverse));margin-left:calc(${S(m[1])} * calc(1 - var(--tw-space-x-reverse)));`;
  if ((m = name.match(/^space-y-(\d+(?:\.\d+)?)$/))) return `--tw-space-y-reverse:0;margin-top:calc(${S(m[1])} * calc(1 - var(--tw-space-y-reverse)));margin-bottom:calc(${S(m[1])} * var(--tw-space-y-reverse));`;
  if ((m = name.match(/^space-x-reverse$/))) return '--tw-space-x-reverse:1';
  if (name === 'space-y-reverse') return '--tw-space-y-reverse:1';
  if ((m = name.match(/^p-(\d+(?:\.\d+)?)$/))) return `padding:${sp(m[1])}`;
  if ((m = name.match(/^px-(\d+(?:\.\d+)?)$/))) return `padding-left:${sp(m[1])};padding-right:${sp(m[1])}`;
  if ((m = name.match(/^py-(\d+(?:\.\d+)?)$/))) return `padding-top:${sp(m[1])};padding-bottom:${sp(m[1])}`;
  if ((m = name.match(/^pt-(\d+(?:\.\d+)?)$/))) return `padding-top:${sp(m[1])}`;
  if ((m = name.match(/^pb-(\d+(?:\.\d+)?)$/))) return `padding-bottom:${sp(m[1])}`;
  if ((m = name.match(/^pl-(\d+(?:\.\d+)?)$/))) return `padding-left:${sp(m[1])}`;
  if ((m = name.match(/^pr-(\d+(?:\.\d+)?)$/))) return `padding-right:${sp(m[1])}`;
  if ((m = name.match(/^m-(\d+(?:\.\d+)?)$/))) return `margin:${sp(m[1])}`;
  if ((m = name.match(/^my-(\d+(?:\.\d+)?)$/))) return `margin-top:${sp(m[1])};margin-bottom:${sp(m[1])}`;
  if ((m = name.match(/^mx-(\d+(?:\.\d+)?)$/))) return `margin-left:${sp(m[1])};margin-right:${sp(m[1])}`;
  if ((m = name.match(/^mt-(\d+(?:\.\d+)?)$/))) return `margin-top:${sp(m[1])}`;
  if ((m = name.match(/^mb-(\d+(?:\.\d+)?)$/))) return `margin-bottom:${sp(m[1])}`;
  if ((m = name.match(/^ml-(\d+(?:\.\d+)?)$/))) return `margin-left:${sp(m[1])}`;
  if ((m = name.match(/^mr-(\d+(?:\.\d+)?)$/))) return `margin-right:${sp(m[1])}`;
  if ((m = name.match(/^gap-(\d+(?:\.\d+)?)$/))) return `gap:${sp(m[1])}`;
  if ((m = name.match(/^gap-x-(\d+(?:\.\d+)?)$/))) return `column-gap:${sp(m[1])}`;
  if ((m = name.match(/^gap-y-(\d+(?:\.\d+)?)$/))) return `row-gap:${sp(m[1])}`;
  if (name === 'justify-between') return 'justify-content:space-between';
  if (name === 'justify-center') return 'justify-content:center';
  if (name === 'justify-start') return 'justify-content:flex-start';
  if (name === 'items-center') return 'align-items:center';
  if (name === 'items-start') return 'align-items:flex-start';
  if (name === 'items-end') return 'align-items:flex-end';
  if (name === 'text-center') return 'text-align:center';
  if (name === 'uppercase') return 'text-transform:uppercase';
  if (name === 'tracking-wide') return 'letter-spacing:0.025em';
  if (name === 'tracking-tight') return 'letter-spacing:-0.025em';
  if (name === 'break-words') return 'overflow-wrap:break-word';
  if (name === 'truncate') return 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  if (name === 'aspect-square') return 'aspect-ratio:1/1';
  if (name === 'object-cover') return 'object-fit:cover';
  if (name === 'cursor-pointer') return 'cursor:pointer';
  if (name === 'focus:outline-none') return '&:focus{outline:2px solid transparent;outline-offset:2px}';
  if (name === 'transition') return 'transition-property:color,background-color,border-color,box-shadow,transform,opacity;transition-timing-function:cubic-bezier(0.4,0,0.2,1);transition-duration:150ms';
  if (name === 'transition-all') return 'transition-property:all;transition-timing-function:cubic-bezier(0.4,0,0.2,1);transition-duration:150ms';
  if ((m = name.match(/^duration-(\d+)$/))) return `transition-duration:${m[1]}ms`;
  if ((m = name.match(/^delay-(\d+)$/))) return `transition-delay:${m[1]}ms`;
  if ((m = name.match(/^ease-(linear|in|out|in-out)$/))) return `transition-timing-function:${m[1].replace('in-out', 'in-out').replace('in', 'ease-in').replace('out', 'ease-out')}`;
  if (name === 'ease-linear') return 'transition-timing-function:linear';
  if ((m = name.match(/^scale-(\d+)$/))) return `transform:scale(${m[1] / 100})`;
  if (name === 'active:scale-95') return '&:active{transform:scale(0.95)}';
  if (name === 'hover:scale-105') return '&:hover{transform:scale(1.05)}';
  if (name === 'animate-pulse') return 'animation:pulse 2s cubic-bezier(0.4,0,0.6,1) infinite';
  if (name === 'overflow-hidden') return 'overflow:hidden';
  if (name === 'overflow-y-auto') return 'overflow-y:auto';
  if (name === 'overflow-x-auto') return 'overflow-x:auto';
  if (name === 'pointer-events-none') return 'pointer-events:none';
  if (name === 'opacity-90') return 'opacity:0.9';
  if ((m = name.match(/^opacity-(\d+)$/))) return `opacity:${m[1] / 100}`;
  if (name === 'border-collapse') return 'border-collapse:collapse';
  if (name === 'disabled:opacity-40') return '&:disabled{opacity:0.4}';
  if (name === 'disabled:opacity-50') return '&:disabled{opacity:0.5}';
  if (name === 'disabled:cursor-not-allowed') return '&:disabled{cursor:not-allowed}';
  if ((m = name.match(/^hover:(bg|text|border)-(.+)$/))) {
    const c = lookupColor(m[2]); if (c == null) return null;
    return `&:hover{${m[1] === 'bg' ? 'background-color' : m[1] === 'text' ? 'color' : 'border-color'}:${c}}`;
  }
  if ((m = name.match(/^focus:(bg|text|border)-(.+)$/))) {
    const c = lookupColor(m[2]); if (c == null) return null;
    return `&:focus{${m[1] === 'bg' ? 'background-color' : m[1] === 'text' ? 'color' : 'border-color'}:${c}}`;
  }
  if ((m = name.match(/^focus:ring-2$/))) return '&:focus{box-shadow:0 0 0 2px var(--tw-ring-color,transparent)}';
  if ((m = name.match(/^ring-(\d+)$/))) return `--tw-ring-color:rgb(59 130 246 / 0.5);box-shadow:0 0 0 ${m[1]}px var(--tw-ring-color)`;
  if ((m = name.match(/^ring-(.+)$/))) { const c = lookupColor(m[1]); if (c != null) return `--tw-ring-color:${c}`; }
  if (name === 'blur-2xl') return '--tw-blur:blur(40px);filter:var(--tw-blur)';
  if ((m = name.match(/^bg-\[(#[0-9a-fA-F]{3,8})\](?:\/(\d+))?$/))) return `background-color:${colorValue(m[1], m[2] ? +m[2] : null)}`;
  if ((m = name.match(/^text-\[(#[0-9a-fA-F]{3,8}|\d+px)\](?:\/(\d+))?$/))) {
    const v = m[1];
    if (v.endsWith('px')) return `font-size:${v}`;
    return `color:${colorValue(v, m[2] ? +m[2] : null)}`;
  }
  if ((m = name.match(/^bg-gradient-to-(br|tr|b|r)$/))) return 'background-image:linear-gradient(to ' + ({ br: 'bottom right', tr: 'top right', b: 'bottom', r: 'right' }[m[1]]) + ',var(--tw-gradient-stops))';
  if ((m = name.match(/^from-(.+)$/))) { const c = lookupColor(m[1]); if (c != null) return `--tw-gradient-from:${c};--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to,rgb(255 255 255 / 0))`; }
  if ((m = name.match(/^to-(.+)$/))) { const c = lookupColor(m[1]); if (c != null) return `--tw-gradient-to:${c}`; }
  if ((m = name.match(/^font-(.+)$/))) {
    const k = m[1];
    if (FONT_WEIGHT[k]) return `font-weight:${FONT_WEIGHT[k]}`;
    if (k === 'mono') return 'font-family:ui-monospace,SFMono-Regular,Menlo,monospace';
    if (k === 'sans') return 'font-family:inherit';
  }
  if ((m = name.match(/^text-(.+)$/))) {
    const fs = FONT_SIZE[m[1]];
    if (fs) return `font-size:${fs[0]};line-height:${fs[1]}`;
    const c = lookupColor(m[1]);
    if (c != null) return `color:${c}`;
    return null;
  }
  if ((m = name.match(/^bg-(.+)$/))) {
    const c = lookupColor(m[1]);
    if (c != null) return `background-color:${c}`;
    return null;
  }
  if ((m = name.match(/^border-(.+)$/))) {
    const c = lookupColor(m[1]);
    if (c != null) return `border-color:${c}`;
    return null;
  }
  const neg = name.match(/^-(\w+)-(\d+(?:\.\d+)?)$/);
  if (neg && ['top','right','bottom','left','inset'].includes(neg[1])) return `${neg[1]}:-${sp(neg[2])}`;
  if (name === '-rotate-90') return 'transform:rotate(-90deg)';
  if (name === 'mx-auto') return 'margin-left:auto;margin-right:auto';
  if (name === 'border-b') return 'border-bottom-width:1px';
  if (name === 'border-t') return 'border-top-width:1px';
  if (name === 'left-0') return 'left:0px';
  if (name === 'right-0') return 'right:0px';
  if (name === 'focus:ring-tomato-500') return '&:focus{--tw-ring-color:#E53935;box-shadow:0 0 0 2px var(--tw-ring-color)}';
  if (name === 'hover:opacity-100') return '&:hover{opacity:1}';
  if (name === 'border') return 'border-width:1px';
  if (name === 'border-t') return 'border-top-width:1px';
  if (name === 'border-b') return 'border-bottom-width:1px';
  if (name === 'border-l') return 'border-left-width:1px';
  if (name === 'border-r') return 'border-right-width:1px';
  if ((m = name.match(/^border-(t|b|l|r)-(.+)$/))) {
    const c = lookupColor(m[2]);
    if (c != null) return `border-${m[1]}-color:${c}`;
    return null;
  }
  if (name.startsWith('rounded')) {
    const rest = name.slice('rounded'.length);
    if (rest === '') return `border-radius:${RADIUS.DEFAULT}`;
    if (rest.startsWith('-[') && rest.endsWith(']')) return `border-radius:${rest.slice(2, -1)}`;
    const m2 = rest.match(/^-(t|r|b|l|tr|tl|br|bl)(?:-(.+))?$/);
    if (m2) {
      const r = RADIUS[m2[2] || 'DEFAULT']; if (!r) return null;
      const sides = { t: `${r} ${r} 0 0`, r: `0 ${r} ${r} 0`, b: `0 0 ${r} ${r}`, l: `${r} 0 0 ${r}`, tr: `0 ${r} 0 0`, tl: `${r} 0 0 0`, br: `0 0 ${r} 0`, bl: `0 0 0 ${r}` };
      return `border-radius:${sides[m2[1]]}`;
    }
    const r = RADIUS[rest.slice(1)]; if (!r) return null;
    return `border-radius:${r}`;
  }
  if (name.startsWith('shadow')) {
    const k = name === 'shadow' ? 'DEFAULT' : name.slice(7);
    if (SHADOW[k] != null) return `box-shadow:${SHADOW[k]}`;
    return null;
  }
  return null;
}

const VARIANTS = ['hover', 'focus', 'active', 'disabled', 'focus-within', 'group-hover'];
function escapeSel(s) { return s.replace(/\\/g, '\\\\'); }
const plain = [], nested = [];
const unused = [];
for (const raw of [...classes].sort()) {
  if (raw.startsWith('no-scrollbar') || raw === 'stat-period-tab' || raw === 'nav-tab-btn' || raw === 'delete-tag-btn') { unused.push(raw); continue; }
  const parts = raw.split(':');
  const css = compileOne(raw);
  if (css == null) { unused.push(raw); continue; }
  if (parts.length === 2 && VARIANTS.includes(parts[0])) {
    nested.push(`.${escapeSel(raw)}${css}`);
  } else if (css.includes('&')) {
    nested.push(`.${escapeSel(raw)}` + css.replace(/&/g, ''));
  } else {
    plain.push(`.${escapeSel(raw)}{${css}}`);
  }
}

const out = `/* 由 build-css.js 从 index.html 自动生成，替代 Tailwind CDN。如需新增类名，重新运行 node build-css.js */
*,:after,:before{box-sizing:border-box;border-style:solid;border-width:0;margin:0;padding:0}
:root{--tw-gradient-from:transparent;--tw-gradient-to:transparent;--tw-ring-color:rgb(59 130 246 / .5)}
html{-webkit-text-size-adjust:100%;line-height:1.5}
body{margin:0}
h1,h2,h3,h4,p{margin:0}
button,input,select,textarea{font-family:inherit;font-size:100%;color:inherit;margin:0}
button{background:none;border:0;cursor:pointer}
a{color:inherit;text-decoration:none}
svg{fill:currentColor}
::-webkit-scrollbar{width:4px;height:4px}
::-webkit-scrollbar-thumb{background:#E53935;border-radius:4px}
.no-scrollbar::-webkit-scrollbar{display:none}
.no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
${plain.join('\n')}
${nested.join('\n')}
`;
fs.mkdirSync(__dirname + '/dist', { recursive: true });
fs.writeFileSync(__dirname + '/dist/tailwind.css', out);
console.log('生成完成: dist/tailwind.css | 规则:', plain.length + nested.length, '| 未识别:', unused.length, unused.join(', '));
