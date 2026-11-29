/* Anatomical tooth art (ported from the React build, plain JS). Exposes window.ToothArt. */
(function(){
/* Portable anatomical tooth art. Plain JS, no framework, no imports.
 * Works in React (dangerouslySetInnerHTML) or vanilla JS (el.innerHTML = ...).
 *
 *   TOOTH_DEFS                       -> put inside <svg><defs>...</defs></svg> once
 *   layoutArch(ids, jaw, primary)    -> [{id, x, y, rot, lx, ly, rl}] position of each tooth on the arch
 *   toothGroup(id, status, opts)     -> SVG string for ONE tooth in local coordinates
 *                                       (crown points to +y, roots to -y). Wrap it in
 *                                       <g transform="translate(x y) rotate(rot)">.
 *   ART_VIEWBOX                      -> {w:760, upper:[0,0,760,420], lower:[0,430,760,440], both:[0,0,760,870]}
 *
 * Status names are the existing patient_teeth.tooth_status values. Unknown statuses get a small amber dot.
 * Tooth ids: permanent FDI '11'..'48'; primary 'UR_A'..'UR_E', 'UL_A'.., 'LR_..', 'LL_..'.
 */

const ART_VIEWBOX = { w: 760, upper: [0, 0, 760, 420], lower: [0, 430, 760, 440], both: [0, 0, 760, 870] };
const ARCH = { cx: 380, up: { cy: 322 }, low: { cy: 548 }, rx: 240, ry: 188 };

const TOOTH_DEFS = `
<linearGradient id="ta-enamel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:#fffef9"/><stop offset=".6" style="stop-color:#f6efdc"/><stop offset="1" style="stop-color:#e6d9b8"/></linearGradient>
<linearGradient id="ta-root" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:#d9bf8c"/><stop offset=".5" style="stop-color:#ecd9ac"/><stop offset="1" style="stop-color:#cfb177"/></linearGradient>
<linearGradient id="ta-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:#fff1a8"/><stop offset=".5" style="stop-color:#e0b43a"/><stop offset="1" style="stop-color:#a87b12"/></linearGradient>
<linearGradient id="ta-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:#f4f6f8"/><stop offset=".5" style="stop-color:#b9c0c8"/><stop offset="1" style="stop-color:#7d8791"/></linearGradient>
<linearGradient id="ta-ti" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:#8f99a3"/><stop offset=".5" style="stop-color:#e3e8ec"/><stop offset="1" style="stop-color:#7b858f"/></linearGradient>
<radialGradient id="ta-gum" cx=".5" cy=".5" r=".6"><stop offset="0" style="stop-color:#f4a3a6"/><stop offset="1" style="stop-color:#d9686f"/></radialGradient>
<radialGradient id="ta-mouth" cx=".5" cy=".5" r=".6"><stop offset="0" style="stop-color:#c8575f;stop-opacity:.28"/><stop offset="1" style="stop-color:#8a2f3a;stop-opacity:.10"/></radialGradient>`;

function info(id) {
  if (id.indexOf('_') > 0) { // primary
    const upper = id[0] === 'U', L = id.split('_')[1];
    const type = L === 'E' || L === 'D' ? 'molar' : L === 'C' ? 'canine' : L === 'B' ? 'inc2' : 'inc1';
    return { upper, type, primary: true, n: { A: 1, B: 2, C: 3, D: 4, E: 5 }[L] };
  }
  const q = +id[0], d = +id[1], upper = q === 1 || q === 2;
  const type = d === 1 ? 'inc1' : d === 2 ? 'inc2' : d === 3 ? 'canine' : d <= 5 ? 'pre' : 'molar';
  return { upper, type, primary: false, n: d, first: d === 4 };
}

function dims(i) {
  let w, ch, rl, roots;
  if (i.type === 'inc1') { w = i.upper ? 36 : 25; ch = 46; rl = 80; roots = 1; }
  else if (i.type === 'inc2') { w = i.upper ? 29 : 27; ch = 43; rl = 72; roots = 1; }
  else if (i.type === 'canine') { w = 33; ch = 50; rl = 96; roots = 1; }
  else if (i.type === 'pre') { w = 34; ch = 38; rl = 68; roots = i.upper && i.first ? 2 : 1; }
  else { w = 50; ch = 36; rl = 64; roots = i.upper ? 3 : 2; if (!i.primary && i.n === 8) { w = 46; rl = 52; } }
  if (i.primary) { w *= 0.82; ch *= 0.8; rl *= 0.78; if (i.type === 'molar') roots = i.upper ? 3 : 2; }
  return { w, ch: ch * 1.12, rl: rl * 0.84, roots };
}

const f = (n) => Math.round(n * 10) / 10;

function crownPath(type, w, ch) {
  const a = w / 2;
  if (type === 'canine') return `M${-a},0 C${-a},${f(ch * .5)} ${f(-w * .3)},${f(ch * .82)} 0,${ch} C${f(w * .3)},${f(ch * .82)} ${a},${f(ch * .5)} ${a},0 Z`;
  if (type === 'pre') return `M${-a},0 C${-a},${f(ch * .7)} ${f(-w * .4)},${ch} ${f(-w * .2)},${f(ch * .92)} Q0,${f(ch * .68)} ${f(w * .2)},${f(ch * .92)} C${f(w * .4)},${ch} ${a},${f(ch * .7)} ${a},0 Z`;
  if (type === 'molar') return `M${-a},0 C${-a},${f(ch * .8)} ${f(-w * .42)},${ch} ${f(-w * .3)},${f(ch * .95)} Q${f(-w * .15)},${f(ch * .66)} 0,${f(ch * .92)} Q${f(w * .15)},${f(ch * .66)} ${f(w * .3)},${f(ch * .95)} C${f(w * .42)},${ch} ${a},${f(ch * .8)} ${a},0 Z`;
  return `M${-a},0 C${-a},${f(ch * .6)} ${f(-w * .36)},${ch} ${f(-w * .14)},${ch} L${f(w * .14)},${ch} C${f(w * .36)},${ch} ${a},${f(ch * .6)} ${a},0 Z`;
}
function rootPath(cx, wr, rl, curve) {
  return `M${f(cx - wr / 2)},0 C${f(cx - wr * .42)},${f(-rl * .5)} ${f(cx - wr * .2 + curve)},${f(-rl * .9)} ${f(cx + curve)},${-f(rl)} C${f(cx + wr * .2 + curve)},${f(-rl * .9)} ${f(cx + wr * .42)},${f(-rl * .5)} ${f(cx + wr / 2)},0 Z`;
}
function rootSpecs(d) {
  const { w, rl, roots } = d;
  if (roots === 1) return [{ cx: 0, wr: w * .78, rl, c: 3 }];
  if (roots === 2) return [{ cx: -w * .24, wr: w * .42, rl, c: -6 }, { cx: w * .24, wr: w * .42, rl, c: 6 }];
  return [{ cx: -w * .3, wr: w * .3, rl: rl * .92, c: -7 }, { cx: 0, wr: w * .28, rl: rl * 1.05, c: 0 }, { cx: w * .3, wr: w * .3, rl: rl * .92, c: 7 }];
}

const CAT = {
  missing: 'ghost', retained_d_missing: 'ghost', impacted: 'impacted', retained_d_impaction: 'impacted', discoloration: 'discol',
  caries: 'caries', decayed: 'caries', root_caries: 'rootcaries', non_restorable: 'nonrest',
  rct: 'rct', rct_Rettt: 'rct2', pulpectomy: 'rct', pulpotomy: 'pulpot', pulpotomy_stainless_crown: 'ssc', pulpectomy_stainless_crown: 'ssc',
  pulpotomy_zirconia_pedo_crown: 'zir', pulpectomy_zirconia_pedo_crown: 'zir', Apicectomy: 'apico',
  amalgam: 'amalgam', composite: 'composite', glass_ionomer: 'gic', veneered: 'veneer', veneered_comp: 'veneer', veneered_emax: 'veneer',
  overlay: 'ginlay', inlay: 'ginlay', onlay: 'ginlay', endo_crown: 'endocrown', crowned: 'crown', crowned_endo: 'crownrct',
  poor_crown: 'poorcrown', poor_filling: 'poorfill', periapical_lesion: 'lesion', perio_endo_lesion: 'lesion2',
  abutment: 'abutment', implant: 'implant', pontic: 'pontic', pocket: 'pocket', recession: 'recession', mobility: 'mobility',
  fracture: 'fracture', attrition: 'attrition', root_resorption: 'resorb', internal_resorption: 'intresorb', root_fracture: 'rootfx',
  pulp_polyp: 'polyp', malaligned: 'tilt', tilted: 'tilt', over_eruption: 'over', under_eruption: 'under', ankylosed: 'anky',
};

/** SVG markup for one tooth. opts: {label, selected} */
function toothGroup(id, status, opts) {
  opts = opts || {};
  const i = info(id), d = dims(i), w = d.w, ch = d.ch, rl = d.rl;
  const cat = status && status !== 'healthy' ? (CAT[status] || 'other') : 'healthy';
  const crown = crownPath(i.type, w, ch);
  const roots = rootSpecs(d);
  const a = w / 2;
  let rootFill = 'url(#ta-root)', crownFill = 'url(#ta-enamel)', rootsSvg = '', post = '', crownStroke = '#b8a27a', tf = '', op = 1, noRoots = false;
  const rootLines = (col, sw) => roots.map((r) => `<path d="M${f(r.cx)},${f(-r.rl * .08)} Q${f(r.cx + r.c * .4)},${f(-r.rl * .5)} ${f(r.cx + r.c * .9)},${f(-r.rl * .9)}" stroke="${col}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`).join('');
  const patch = (fill, stroke) => `<path d="M${f(-w * .2)},${f(ch * .32)} Q0,${f(ch * .18)} ${f(w * .2)},${f(ch * .32)} Q${f(w * .26)},${f(ch * .62)} 0,${f(ch * .66)} Q${f(-w * .26)},${f(ch * .62)} ${f(-w * .2)},${f(ch * .32)} Z" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
  const cap = (fill, stroke) => `<path d="${crown}" fill="${fill}" fill-opacity=".93" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" transform="translate(0 -1) scale(1.06 1.03)"/><path d="M${f(-w * .3)},${f(ch * .25)} Q${f(-w * .1)},${f(ch * .1)} ${f(w * .1)},${f(ch * .22)}" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  switch (cat) {
    case 'ghost': op = .22; crownStroke = '#8896a8'; break;
    case 'impacted': op = .55; crownStroke = '#8896a8'; post = `<path d="M0,${f(ch + 12)} l-6,-9 h12 z" fill="#64748b"/>`; break;
    case 'discol': crownFill = '#d8b24a'; post = `<path d="${crown}" fill="#a8741a" fill-opacity=".25"/>`; break;
    case 'caries': post = `<ellipse cx="${f(w * .12)}" cy="${f(ch * .55)}" rx="${f(w * .2)}" ry="${f(ch * .2)}" fill="#3b2314" fill-opacity=".9"/><ellipse cx="${f(w * .05)}" cy="${f(ch * .5)}" rx="${f(w * .09)}" ry="${f(ch * .09)}" fill="#1c0f08"/>`; break;
    case 'rootcaries': post = `<ellipse cx="${f(-w * .3)}" cy="-9" rx="5.5" ry="8" fill="#3b2314" fill-opacity=".9"/>`; break;
    case 'nonrest': crownFill = '#6b6258'; rootFill = '#8b7f6c'; post = `<path d="M${f(-a * .7)},${f(ch * .15)} L${f(a * .7)},${f(ch * .85)} M${f(a * .7)},${f(ch * .15)} L${f(-a * .7)},${f(ch * .85)}" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>`; break;
    case 'rct': post = rootLines('#2f7de1', 3.2); break;
    case 'rct2': post = rootLines('#2f7de1', 3.2) + rootLines('#ef4444', 1.2) + `<circle cx="0" cy="${f(ch * .4)}" r="3" fill="#2f7de1"/>`; break;
    case 'pulpot': post = `<path d="M${f(-w * .18)},${f(ch * .12)} Q0,${f(ch * .6)} ${f(w * .18)},${f(ch * .12)} Z" fill="#e5546b"/>`; break;
    case 'ssc': post = cap('url(#ta-silver)', '#6b7480') + rootLines('#2f7de1', 2.4); break;
    case 'zir': post = cap('#fbfbff', '#9aa6c7') + rootLines('#2f7de1', 2.4); break;
    case 'apico': post = roots.map((r) => `<path d="M${f(r.cx - r.wr * .55 + r.c)},${f(-r.rl + 3)} L${f(r.cx + r.wr * .55 + r.c)},${f(-r.rl + 9)}" stroke="#ef4444" stroke-width="2.2"/>`).join(''); break;
    case 'amalgam': post = patch('url(#ta-silver)', '#5b6670'); break;
    case 'composite': post = patch('#cfe9ff', '#5aa0d6'); break;
    case 'gic': post = patch('#f7e6a3', '#c9a73a'); break;
    case 'ginlay': post = `<path d="M${f(-w * .32)},${f(ch * .3)} L${f(w * .32)},${f(ch * .3)} L${f(w * .28)},${f(ch * .8)} L${f(-w * .28)},${f(ch * .8)} Z" fill="url(#ta-gold)" stroke="#8a640c" stroke-width="1.2"/>`; break;
    case 'veneer': post = `<path d="${crown}" fill="#ffffff" fill-opacity=".55" stroke="#7aa7e8" stroke-width="1.6" stroke-dasharray="3 2"/>`; break;
    case 'crown': post = cap('url(#ta-gold)', '#8a640c'); break;
    case 'crownrct': post = cap('url(#ta-gold)', '#8a640c') + rootLines('#2f7de1', 3.2); break;
    case 'endocrown': post = cap('#f3ead2', '#c9a73a') + rootLines('#2f7de1', 3); break;
    case 'poorcrown': post = cap('url(#ta-gold)', '#ef4444') + `<path d="${crown}" fill="none" stroke="#ef4444" stroke-width="1.6" stroke-dasharray="3 2"/>`; break;
    case 'poorfill': post = patch('url(#ta-silver)', '#ef4444'); break;
    case 'lesion': post = roots.map((r) => `<circle cx="${f(r.cx + r.c)}" cy="${f(-r.rl - 2)}" r="${f(w * .2 + 2)}" fill="#c0262d" fill-opacity=".55" stroke="#7f1d1d" stroke-dasharray="2 2"/>`).join(''); break;
    case 'lesion2': post = `<path d="M${f(-w * .5)},${f(-rl * .15)} Q0,${f(-rl * .55)} ${f(w * .5)},${f(-rl * .15)}" stroke="#c0262d" stroke-width="5" fill="none" stroke-opacity=".6"/>` + roots.map((r) => `<circle cx="${f(r.cx + r.c)}" cy="${f(-r.rl - 2)}" r="${f(w * .18 + 2)}" fill="#c0262d" fill-opacity=".55"/>`).join(''); break;
    case 'implant': {
      noRoots = true; const n = 7, s = rl * .95;
      rootsSvg = `<path d="M${f(-w * .2)},0 L${f(w * .2)},0 L${f(w * .15)},${f(-s)} L0,${f(-s - 6)} L${f(-w * .15)},${f(-s)} Z" fill="url(#ta-ti)" stroke="#59636d" stroke-width="1"/>` + Array.from({ length: n }, (_, k) => `<path d="M${f(-w * .2 + k * .3)},${f(-k * s / n - 3)} L${f(w * .2 - k * .3)},${f(-k * s / n - 6)}" stroke="#59636d" stroke-width="1.2"/>`).join('');
      crownFill = '#fbfbff'; post = `<rect x="${f(-w * .12)}" y="-4" width="${f(w * .24)}" height="6" fill="#aab3bc"/>`; break; }
    case 'pontic': noRoots = true; crownFill = '#fbfbff'; crownStroke = '#9aa6c7'; post = `<path d="M${f(-a - 3)},-3 L${f(a + 3)},-3" stroke="#e0b43a" stroke-width="4" stroke-linecap="round"/>`; rootsSvg = roots.map((r) => `<path d="${rootPath(r.cx, r.wr, r.rl, r.c)}" fill="none" stroke="#8896a8" stroke-dasharray="3 3" opacity=".6"/>`).join(''); break;
    case 'abutment': post = cap('url(#ta-gold)', '#8a640c') + `<path d="M${f(-a - 4)},-3 L${f(a + 4)},-3" stroke="#e0b43a" stroke-width="4" stroke-linecap="round"/>`; break;
    case 'pocket': post = `<circle cx="${f(-a - 3)}" cy="-6" r="3" fill="#b91c1c"/><circle cx="${f(a + 3)}" cy="-6" r="3" fill="#b91c1c"/><path d="M${f(-a - 3)},-6 L${f(a + 3)},-6" stroke="#b91c1c" stroke-width="1.4" stroke-dasharray="2 2"/>`; break;
    case 'recession': post = `<path d="M${f(-a - 4)},${f(-14)} Q0,${f(-4)} ${f(a + 4)},${f(-14)}" stroke="#ef4444" stroke-width="2.4" fill="none"/>`; break;
    case 'mobility': post = `<path d="M${f(-a - 14)},${f(ch * .5)} h10 m-3,-4 l3,4 l-3,4 M${f(a + 14)},${f(ch * .5)} h-10 m3,-4 l-3,4 l3,4" stroke="#f59e0b" stroke-width="2" fill="none"/>`; break;
    case 'fracture': post = `<path d="M${f(-a * .3)},2 L${f(a * .1)},${f(ch * .35)} L${f(-a * .15)},${f(ch * .55)} L${f(a * .4)},${f(ch * .9)}" stroke="#7a1f1f" stroke-width="2" fill="none"/>`; break;
    case 'attrition': post = `<rect x="${f(-a)}" y="${f(ch - 6)}" width="${w}" height="6" fill="#d1c4a0"/>`; break;
    case 'resorb': post = roots.map((r) => `<circle cx="${f(r.cx - r.wr * .45)}" cy="${f(-r.rl * .45)}" r="3.4" fill="#e5546b"/><circle cx="${f(r.cx + r.wr * .45)}" cy="${f(-r.rl * .6)}" r="3" fill="#e5546b"/>`).join(''); break;
    case 'intresorb': post = `<ellipse cx="0" cy="${f(ch * .35)}" rx="${f(w * .14)}" ry="${f(ch * .22)}" fill="#e5546b" fill-opacity=".85"/>`; break;
    case 'rootfx': post = `<path d="M${f(-w * .4)},${f(-rl * .5)} l${f(w * .2)},-5 l${f(w * .2)},6 l${f(w * .2)},-6 l${f(w * .2)},5" stroke="#7a1f1f" stroke-width="2.2" fill="none"/>`; break;
    case 'polyp': post = `<circle cx="0" cy="${f(ch * .45)}" r="${f(w * .14)}" fill="#e5546b" stroke="#9f1239"/>`; break;
    case 'tilt': tf = 'rotate(14)'; break;
    case 'over': tf = `translate(0 ${f(ch * .22)})`; break;
    case 'under': tf = `translate(0 ${f(-ch * .22)})`; break;
    case 'anky': post = roots.map((r) => `<path d="${rootPath(r.cx, r.wr + 5, r.rl, r.c)}" fill="none" stroke="#7c3aed" stroke-width="2"/>`).join(''); break;
    case 'other': post = `<circle cx="0" cy="${f(ch * .45)}" r="5" fill="#f59e0b" stroke="#92400e"/>`; break;
    default: break;
  }
  if (!noRoots) rootsSvg = roots.map((r) => `<path d="${rootPath(r.cx, r.wr, r.rl, r.c)}" fill="${rootFill}" stroke="#a88f5c" stroke-width="1"/>`).join('');
  const fiss = i.type === 'molar' ? `<path d="M${f(-w * .28)},${f(ch * .4)} Q0,${f(ch * .6)} ${f(w * .28)},${f(ch * .4)} M0,${f(ch * .25)} V${f(ch * .7)}" stroke="#bfae86" stroke-width="1" fill="none"/>` : i.type === 'pre' ? `<path d="M${f(-w * .2)},${f(ch * .45)} Q0,${f(ch * .6)} ${f(w * .2)},${f(ch * .45)}" stroke="#bfae86" stroke-width="1" fill="none"/>` : '';
  const sel = opts.selected ? `<ellipse cx="0" cy="${f((ch - rl) / 2)}" rx="${f(w * .78)}" ry="${f((ch + rl) / 2 + 8)}" fill="#22d3ee" fill-opacity=".22" stroke="#06b6d4" stroke-width="2.2"/>` : '';
  const dash = cat === 'ghost' || cat === 'impacted' ? ' stroke-dasharray="4 3"' : '';
  const hit = `<rect x="${f(-w * .7)}" y="${f(-rl - 6)}" width="${f(w * 1.4)}" height="${f(rl + ch + 12)}" fill="transparent"/>`;
  const title = opts.label ? `<title>${String(opts.label).replace(/[<&>]/g, '')}</title>` : '';
  return `${title}${sel}<g class="ta-body" opacity="${op}"${tf ? ` transform="${tf}"` : ''}>${rootsSvg}<path d="${crown}" fill="${crownFill}" stroke="${crownStroke}" stroke-width="1.3"${dash}/>${cat === 'healthy' || cat === 'ghost' ? fiss : ''}${post}</g>${hit}`;
}

/** Positions for one jaw. ids are left-to-right as the viewer sees them (patient's right on the left). */
function layoutArch(ids, jaw, primary) {
  const upper = jaw === 'upper';
  const rx = primary ? 190 : ARCH.rx, ry = primary ? 150 : ARCH.ry, cx = ARCH.cx, cy = upper ? ARCH.up.cy : ARCH.low.cy;
  const T0 = Math.PI + 0.14, T1 = -0.14, N = 500;
  const pt = (t) => ({ x: cx + rx * Math.cos(t), y: upper ? cy - ry * Math.sin(t) : cy + ry * Math.sin(t) });
  const cum = [0]; let prev = pt(T0);
  for (let k = 1; k <= N; k++) { const p = pt(T0 + (T1 - T0) * k / N); cum.push(cum[k - 1] + Math.hypot(p.x - prev.x, p.y - prev.y)); prev = p; }
  const L = cum[N], ws = ids.map((id) => dims(info(id)).w);
  const sum = ws.reduce((x, y) => x + y, 0);
  const gap = Math.max(1, Math.min(10, (L - sum) / (ids.length - 1) - 0.5));
  let pos = (L - (sum + gap * (ids.length - 1))) / 2;
  return ids.map((id, n) => {
    const s = pos + ws[n] / 2; pos += ws[n] + gap;
    let k = 0; while (k < N && cum[k] < s) k++;
    const t = T0 + (T1 - T0) * k / N, p = pt(t);
    const nx = Math.cos(t) / rx, ny = (upper ? -Math.sin(t) : Math.sin(t)) / ry, m = Math.hypot(nx, ny);
    const ox = nx / m, oy = ny / m, rot = Math.atan2(ox, -oy) * 180 / Math.PI, rl = dims(info(id)).rl;
    return { id, x: f(p.x), y: f(p.y), rot: f(rot), lx: f(p.x + ox * (rl + 17)), ly: f(p.y + oy * (rl + 17) + 4), rl };
  });
}

function archGeometry(primary) { return { rx: primary ? 190 : ARCH.rx, ry: primary ? 150 : ARCH.ry, cx: ARCH.cx, upCy: ARCH.up.cy, lowCy: ARCH.low.cy }; }

window.ToothArt={ART_VIEWBOX:ART_VIEWBOX,TOOTH_DEFS:TOOTH_DEFS,layoutArch:layoutArch,toothGroup:toothGroup,archGeometry:archGeometry};
})();
