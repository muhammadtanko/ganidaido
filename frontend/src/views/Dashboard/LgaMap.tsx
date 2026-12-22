import { useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { KADUNA_LGA_SHAPES, KADUNA_MAP_HEIGHT, KADUNA_MAP_WIDTH } from '../../data/kadunaLgaMap';

export interface LgaMapRow {
  lga: string;
  count: number;
  score: number;
  avgProgress: number;
  verifiedCount: number;
  openFeedback: number;
  overdueCount: number;
  troubled: number;
}

type Indicator = 'score' | 'progress' | 'verified';

const INDICATORS: { key: Indicator; label: string; blurb: string; unit: string }[] = [
  { key: 'score', label: 'Health score', blurb: 'overall health score', unit: '/100' },
  { key: 'progress', label: 'Average progress', blurb: 'average reported progress', unit: '%' },
  { key: 'verified', label: 'Field verification', blurb: 'of projects field-verified', unit: '%' },
];

export const BANDS = [
  { min: 75, label: '75 - 100%', color: '#5b4b9a' },
  { min: 50, label: '50 - 75%', color: '#9bc7a4' },
  { min: 25, label: '25 - 50%', color: '#f3c07f' },
  { min: 0, label: '0 - 25%', color: '#e5805a' },
];
const NO_DATA = 'var(--n-300)';
const VIEW_W = KADUNA_MAP_WIDTH + 200;
const CALLOUT_X = KADUNA_MAP_WIDTH + 15;
// Small LGAs can't hold their name, so it sits in the margin on a leader line.
const CALLOUTS: Record<string, number> = {
  Makarfi: 40, Kudan: 72, 'Sabon Gari': 104, Zaria: 136,
  'Kaduna North': 345, 'Kaduna South': 380, Kaura: 690, Jaba: 735,
};
const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

const valueOf = (r: LgaMapRow, k: Indicator) =>
  k === 'score' ? r.score : k === 'progress' ? r.avgProgress : r.count ? Math.round((r.verifiedCount / r.count) * 100) : 0;
const bandColor = (v: number) => (BANDS.find(b => v >= b.min) ?? BANDS[BANDS.length - 1]).color;

export function LgaMap({ rows, onSelect }: { rows: LgaMapRow[]; onSelect: (lga: string) => void }) {
  const [indicator, setIndicator] = useState<Indicator>('score');
  const [hover, setHover] = useState<{ lga: string; x: number; y: number } | null>(null);
  const [view, setView] = useState({ s: 1, tx: 0, ty: 0 });
  const boxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);

  const byName = new Map(rows.map(r => [r.lga, r]));
  const ind = INDICATORS.find(i => i.key === indicator)!;
  const hovered = hover ? byName.get(hover.lga) : undefined;

  const zoomBy = (f: number) => setView(v => {
    const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.s * f));
    const cx = VIEW_W / 2, cy = KADUNA_MAP_HEIGHT / 2;
    return s === MIN_ZOOM ? { s, tx: 0, ty: 0 } : { s, tx: cx - (cx - v.tx) * (s / v.s), ty: cy - (cy - v.ty) * (s / v.s) };
  });

  const track = (e: React.PointerEvent, lga: string) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (box) setHover({ lga, x: e.clientX - box.left, y: e.clientY - box.top });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const w = svgRef.current?.getBoundingClientRect().width;
    if (!d || !w || e.buttons !== 1) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    if (d.moved && view.s > 1) {
      const k = VIEW_W / w;
      setHover(null);
      setView(v => ({ ...v, tx: d.tx + dx * k, ty: d.ty + dy * k }));
    }
  };
  const select = (lga: string) => {
    if (drag.current?.moved) return;
    onSelect(lga);
  };

  const boxW = boxRef.current?.clientWidth ?? 600;
  const flip = hover ? hover.x > boxW * 0.55 : false;
  const fs = 20 / view.s;

  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="card-title" style={{ margin: 0 }}>Performance map — Kaduna State</div>
        <select className="form-select" style={{ width: 'auto' }} value={indicator} onChange={e => setIndicator(e.target.value as Indicator)} aria-label="Map indicator">
          {INDICATORS.map(i => <option key={i.key} value={i.key}>{i.label}</option>)}
        </select>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', margin: '12px 0', fontSize: 12, color: 'var(--text-secondary)' }}>
        {BANDS.map(b => (
          <span key={b.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 22, height: 10, background: b.color, border: '1px solid var(--n-400)' }} /> {b.label}
          </span>
        ))}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 22, height: 10, background: NO_DATA, border: '1px solid var(--n-400)' }} /> No projects
        </span>
      </div>
      <p className="form-helper" style={{ marginTop: 0 }}>
        Each score is calculated from the projects, verifications, community feedback and commitments recorded for that LGA. Hover an LGA for its details; click it to open the breakdown below.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <div ref={boxRef} style={{ position: 'relative', flex: '1 1 100%', minWidth: 0 }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VIEW_W} ${KADUNA_MAP_HEIGHT}`}
            style={{ width: '100%', height: 'auto', display: 'block', touchAction: view.s > 1 ? 'none' : 'auto', cursor: view.s > 1 ? 'grab' : 'default' }}
            role="group"
            aria-label="Map of Kaduna State local government areas"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHover(null)}
          >
            <g transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
              {KADUNA_LGA_SHAPES.map(sh => {
                const r = byName.get(sh.name);
                const has = !!r && r.count > 0;
                const v = r ? valueOf(r, indicator) : 0;
                const active = hover?.lga === sh.name;
                return (
                  <path
                    key={sh.name}
                    d={sh.d}
                    fill={has ? bandColor(v) : NO_DATA}
                    stroke={active ? 'var(--text-primary)' : '#111'}
                    strokeWidth={(active ? 2.6 : 1) / view.s}
                    strokeLinejoin="round"
                    style={{ cursor: 'pointer', outline: 'none' }}
                    tabIndex={0}
                    role="button"
                    aria-label={has ? `${sh.name}: ${v}${ind.unit}, ${r!.count} projects` : `${sh.name}: no projects`}
                    onPointerEnter={e => track(e, sh.name)}
                    onPointerMove={e => track(e, sh.name)}
                    onClick={() => select(sh.name)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(sh.name); } }}
                  />
                );
              })}
              {KADUNA_LGA_SHAPES.filter(sh => !(sh.name in CALLOUTS)).map(sh => (
                <text
                  key={`t-${sh.name}`}
                  x={sh.cx}
                  y={sh.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={fs}
                  fontWeight={500}
                  fill="#26325b"
                  stroke="#fff"
                  strokeWidth={4 / view.s}
                  paintOrder="stroke"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {sh.name}
                </text>
              ))}
              {KADUNA_LGA_SHAPES.filter(sh => sh.name in CALLOUTS).map(sh => {
                const ly = CALLOUTS[sh.name];
                return (
                  <g
                    key={`c-${sh.name}`}
                    style={{ cursor: 'pointer' }}
                    onPointerEnter={e => track(e, sh.name)}
                    onPointerMove={e => track(e, sh.name)}
                    onClick={() => select(sh.name)}
                  >
                    <line x1={sh.cx} y1={sh.cy} x2={CALLOUT_X - 6} y2={ly} stroke="var(--text-secondary)" strokeWidth={1 / view.s} />
                    <circle cx={sh.cx} cy={sh.cy} r={3.5 / view.s} fill="#26325b" stroke="#fff" strokeWidth={1 / view.s} />
                    <text x={CALLOUT_X} y={ly} dominantBaseline="central" fontSize={fs} fontWeight={500} fill="var(--text-primary)" style={{ userSelect: 'none' }}>{sh.name}</text>
                  </g>
                );
              })}
            </g>
          </svg>

          <div style={{ position: 'absolute', top: 0, right: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button type="button" className="btn btn-secondary btn-sm" aria-label="Zoom in" onClick={() => zoomBy(1.5)}><Plus size={14} /></button>
            <button type="button" className="btn btn-secondary btn-sm" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.5)}><Minus size={14} /></button>
            <button type="button" className="btn btn-secondary btn-sm" aria-label="Reset map" onClick={() => setView({ s: 1, tx: 0, ty: 0 })}><RotateCcw size={14} /></button>
          </div>

          {hover && (
            <div
              role="tooltip"
              style={{
                position: 'absolute', top: Math.max(0, hover.y + 14), left: flip ? undefined : hover.x + 14, right: flip ? boxW - hover.x + 14 : undefined,
                width: 250, padding: '14px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 'var(--r-sm)', boxShadow: '0 6px 20px rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 5,
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{hover.lga} LGA</div>
              {hovered && hovered.count > 0 ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 30, fontWeight: 700, lineHeight: 1, color: bandColor(valueOf(hovered, indicator)), filter: 'brightness(0.85)' }}>{valueOf(hovered, indicator)}</span>
                    <span style={{ fontSize: 15, color: 'var(--text-secondary)' }}>{ind.unit}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
                    {indicator === 'verified' ? `${hovered.verifiedCount} of ${hovered.count} projects field-verified` : `${ind.label} based on ${hovered.count} project${hovered.count > 1 ? 's' : ''}`}
                  </div>
                  <div style={{ fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderTop: '1px solid var(--border)' }}><span>Projects</span><strong>{hovered.count}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderTop: '1px solid var(--border)' }}><span>Average progress</span><strong>{hovered.avgProgress}%</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderTop: '1px solid var(--border)' }}><span>Field-verified</span><strong>{hovered.verifiedCount} / {hovered.count}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderTop: '1px solid var(--border)' }}><span>Delayed / stalled</span><strong>{hovered.troubled}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderTop: '1px solid var(--border)' }}><span>Open community issues</span><strong>{hovered.openFeedback}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderTop: '1px solid var(--border)' }}><span>Overdue commitments</span><strong>{hovered.overdueCount}</strong></div>
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>No projects registered in this LGA yet.</div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
