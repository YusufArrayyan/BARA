// Peta skematis SVG: batas konsesi, bekas bakar, titik panas, bukti, sensor.
// Tanpa tile eksternal agar tetap jalan luring. Semua fungsi peta punya padanan tabel (PRD bagian 12).
import { esc } from './ui.js';

const RIVER = 'M-20,610 C120,560 180,640 300,590 C420,540 470,430 560,420 C650,410 700,470 780,440 C860,410 920,330 1020,300';
const DOME = '90,560 250,600 420,640 560,690 90,690';

const centroid = (pts) => {
  const a = pts.split(' ').map((p) => p.split(',').map(Number));
  return [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length];
};

export function renderMap({ concessions, hotspots = [], sensors = [], evidence = [], layers, selected, labels = true, interactive = true, view = '0 0 1000 700' }) {
  const L = { batas: true, bakar: true, panas: true, bukti: false, sensor: true, ...layers };
  const defs = `<defs>
    <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#EA580C" fill-opacity=".16"/><line x1="0" y1="0" x2="0" y2="9" stroke="#C2410C" stroke-width="2.2" stroke-opacity=".75"/></pattern>
    <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#D3DDD9" stroke-width=".8"/></pattern>
  </defs>`;
  const bg = `<rect class="map-svg-bg" width="1000" height="700"/><rect width="1000" height="700" fill="url(#grid)"/>
    <polygon points="${DOME}" fill="#DCE8E3" opacity=".6"/>
    <path d="${RIVER}" fill="none" stroke="#B7D1D9" stroke-width="16" stroke-linecap="round" opacity=".8"/>
    <path d="${RIVER}" fill="none" stroke="#9FC2CD" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>
    <text x="40" y="650" font-size="13" fill="#5B7A83" font-style="italic">Sungai Kahayan (skematis)</text>`;

  let out = '';
  for (const c of concessions) {
    const sel = selected === c.id;
    const pp = c.poligon.split(' ').map((q) => q.split(',').map(Number));
    const ctr = [centroid(c.poligon)[0], Math.min(...pp.map((q) => q[1])) + 44];
    const late = c.tenggatLewat;
    const stroke = sel ? '#14213D' : '#334155';
    if (L.batas) out += `<polygon class="poly" data-cid="${c.id}" tabindex="${interactive ? 0 : -1}" role="${interactive ? 'button' : 'img'}" aria-label="${esc(c.nama)}, ${esc(c.jenis)}" points="${c.poligon}" fill="#0F766E" fill-opacity="${sel ? 0.2 : 0.09}" stroke="${stroke}" stroke-width="${sel ? 3.5 : 2}" stroke-linejoin="round" ${late ? 'stroke-dasharray="10 5"' : ''}/>`;
    if (L.bakar) out += `<polygon points="${c.bekasBakar}" fill="url(#hatch)" stroke="#C2410C" stroke-width="1.5" stroke-linejoin="round" pointer-events="none"/>`;
    if (labels && L.batas) {
      const short = c.nama.replace(/^PT /, '');
      out += `<g pointer-events="none"><text x="${ctr[0]}" y="${ctr[1] - 6}" text-anchor="middle" font-family="Source Serif 4, serif" font-weight="600" font-size="17" fill="#14213D" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">${esc(short)}</text><text x="${ctr[0]}" y="${ctr[1] + 14}" text-anchor="middle" font-size="12" fill="#475569" paint-order="stroke" stroke="#fff" stroke-width="3.5" stroke-linejoin="round">${esc(c.jenis)}</text></g>`;
    }
  }
  if (L.bukti) {
    for (const e of evidence) {
      const ok = e.status === 'lolos';
      out += `<rect x="${e.x - 6}" y="${e.y - 6}" width="12" height="12" rx="2" fill="${ok ? '#0F766E' : '#fff'}" stroke="${ok ? '#fff' : '#475569'}" stroke-width="2"><title>${esc(e.id)}: ${esc(e.jenis)}, ${esc(e.statusLabel)}</title></rect>`;
    }
  }
  if (L.sensor) {
    for (const s of sensors) {
      const flags = s.flags || [];
      const warn = flags.includes('asap');
      const dry = flags.includes('kering');
      const ring = warn ? '#B93C07' : dry ? '#A16207' : '#0F766E';
      out += `<g data-sid="${s.id}" class="sensor" tabindex="${interactive ? 0 : -1}" role="img" aria-label="Sensor ${esc(s.id)} ${esc(s.nama)}${warn ? ', waspada asap' : dry ? ', muka air di bawah ambang' : ''}"><circle cx="${s.x}" cy="${s.y}" r="13" fill="#fff" stroke="${ring}" stroke-width="2.5"/><circle cx="${s.x}" cy="${s.y}" r="4.5" fill="${ring}"/>${warn ? `<text x="${s.x + 17}" y="${s.y - 12}" font-size="13" font-weight="700" fill="#B93C07" paint-order="stroke" stroke="#fff" stroke-width="3.5">!</text>` : ''}<title>${esc(s.id)} ${esc(s.nama)}</title></g>`;
    }
  }
  if (L.panas) {
    for (const h of hotspots) {
      const { x, y } = h;
      out += `<g data-hid="${h.id}" role="img" aria-label="Titik panas ${h.aktif ? 'aktif' : 'lama'}, ${esc(h.sumber)}"><path d="M${x},${y - 13} L${x + 12},${y + 9} L${x - 12},${y + 9} Z" fill="${h.aktif ? '#EA580C' : '#fff'}" stroke="#B93C07" stroke-width="2.2" stroke-linejoin="round"/>${h.aktif ? `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#EA580C" stroke-width="1.5" opacity=".5"><animate attributeName="r" from="14" to="34" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" from=".6" to="0" dur="2.4s" repeatCount="indefinite"/></circle>` : ''}<title>Titik panas ${esc(h.id)} (${esc(h.sumber)})</title></g>`;
    }
  }
  const scale = `<g transform="translate(960,640)" text-anchor="middle" font-size="11" fill="#475569"><path d="M0,-14 L7,6 L0,2 L-7,6 Z" fill="#14213D"/><text y="20">U</text></g>`;
  return `<svg class="map" viewBox="${view}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Peta skematis konsesi pilot, Kabupaten Pulang Pisau">${defs}${bg}${out}${scale}</svg>`;
}

export function legend() {
  return `<div class="legend" aria-label="Legenda peta">
    <span><svg width="22" height="14" aria-hidden="true"><rect x="1" y="1" width="20" height="12" fill="#0F766E" fill-opacity=".15" stroke="#334155" stroke-width="2"/></svg>Batas konsesi</span>
    <span><svg width="22" height="14" aria-hidden="true"><rect x="1" y="1" width="20" height="12" fill="url(#hatch)" stroke="#C2410C"/></svg>Bekas bakar</span>
    <span><svg width="22" height="16" aria-hidden="true"><path d="M11,2 L20,14 L2,14 Z" fill="#EA580C" stroke="#B93C07" stroke-width="2"/></svg>Titik panas (aktif terisi, lama kosong)</span>
    <span><svg width="22" height="16" aria-hidden="true"><circle cx="11" cy="8" r="6" fill="#fff" stroke="#0F766E" stroke-width="2.5"/><circle cx="11" cy="8" r="2" fill="#0F766E"/></svg>Sensor lahan</span>
    <span><svg width="22" height="16" aria-hidden="true"><rect x="5" y="2" width="12" height="12" rx="2" fill="#0F766E"/></svg>Bukti lolos (kosong: belum)</span>
    <span class="xs" style="color:#475569">Skematis, tidak berskala</span>
  </div>`;
}
