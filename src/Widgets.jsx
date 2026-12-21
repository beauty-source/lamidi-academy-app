import { useState } from 'react'
import { BUNNY_LIBRARY } from './lib/supabase'
import { LAYERS, FQ, TYPE, CLEAN, CREAM, TIPS_AQ, TIPS_MN, ZONES, SHAPES, TAGPOS } from './data/courses'

export function Video({ id, title }) {
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="video">
        <iframe src={`https://iframe.mediadelivery.net/embed/${BUNNY_LIBRARY}/${id}?autoplay=false&preload=false&responsive=true`}
          title={title || 'Video'} loading="lazy" allow="accelerometer; gyroscope; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
      {title && <div style={{ fontSize: 13, fontWeight: 800 }} className="muted">▶ {title}</div>}
    </div>
  )
}

export function Skin3D() {
  const [rot, setRot] = useState(-35)
  const [open, setOpen] = useState(false)
  const [layer, setLayer] = useState(0)
  const gap = open ? 34 : 0
  const tot = LAYERS.reduce((a, l) => a + l.h, 0) + gap * 2
  let acc = 0
  const pick = (i) => { setLayer(i); setOpen(true) }
  const face = (l, i, style, bg) => (
    <div style={{ position: 'absolute', backfaceVisibility: 'hidden', transition: 'opacity .4s', background: bg, opacity: open && i !== layer ? 0.55 : 1, outline: open && i === layer ? '2px solid #161616' : 'none', ...style }} />
  )
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 style={{ margin: 0 }}>Haut in 3D</h2><span className="muted" style={{ fontSize: 12 }}>Aufklappen, drehen, antippen</span>
      </div>
      <div style={{ height: 300, perspective: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(70% 70% at 50% 40%, #fff 0%, #eeece9 100%)', borderRadius: 28, overflow: 'hidden', position: 'relative' }}>
        <div className="eyebrow" style={{ position: 'absolute', left: 16, top: 14 }}>{open ? 'Schichten geöffnet' : 'Hautblock'}</div>
        <div style={{ position: 'relative', width: 0, height: 0, marginTop: -10, transformStyle: 'preserve-3d', transform: `rotateX(-24deg) rotateY(${rot}deg)`, transition: 'transform .8s cubic-bezier(.2,.8,.2,1)' }}>
          {LAYERS.map((l, i) => {
            const y = acc + l.h / 2 - tot / 2; acc += l.h + gap
            const side = { left: -75, top: -l.h / 2, width: 150, height: l.h }
            const cap = { left: -75, top: -75, width: 150, height: 150 }
            return (
              <div key={i} onClick={() => pick(i)} style={{ position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d', transform: `translateY(${y}px)`, transition: 'transform .8s cubic-bezier(.2,.8,.2,1)', cursor: 'pointer' }}>
                {face(l, i, { ...side, transform: 'translateZ(75px)' }, l.front)}
                {face(l, i, { ...side, transform: 'rotateY(180deg) translateZ(75px)' }, l.side)}
                {face(l, i, { ...side, transform: 'rotateY(90deg) translateZ(75px)' }, l.side)}
                {face(l, i, { ...side, transform: 'rotateY(-90deg) translateZ(75px)' }, l.front)}
                {face(l, i, { ...cap, transform: `rotateX(90deg) translateZ(${l.h / 2}px)` }, l.cap)}
                {face(l, i, { ...cap, transform: `rotateX(-90deg) translateZ(${l.h / 2}px)` }, l.base)}
              </div>
            )
          })}
        </div>
        <div className="row" style={{ position: 'absolute', left: 12, right: 12, bottom: 12, gap: 8 }}>
          <button className="press" aria-label="Nach links drehen" onClick={() => setRot(rot - 45)} style={round}>‹</button>
          <button className="pill sm press" style={{ flex: 1 }} onClick={() => setOpen(!open)}>{open ? 'Zuklappen' : 'Aufklappen'}</button>
          <button className="press" aria-label="Nach rechts drehen" onClick={() => setRot(rot + 45)} style={round}>›</button>
        </div>
      </div>
      <div className="row" style={{ gap: 6 }}>
        {LAYERS.map((l, i) => <button key={i} className="press" onClick={() => pick(i)} style={{ flex: 1, height: 38, borderRadius: 999, border: '1px solid #161616', background: i === layer ? '#161616' : '#fff', color: i === layer ? '#fff' : '#161616', fontSize: 12, fontWeight: 800 }}>{l.short}</button>)}
      </div>
      <div style={{ borderLeft: '3px solid #161616', padding: '2px 0 2px 14px' }}>
        <div style={{ fontSize: 17, fontWeight: 900 }}>{LAYERS[layer].name}</div>
        <p>{LAYERS[layer].text}</p>
      </div>
    </div>
  )
}
const round = { width: 40, height: 40, borderRadius: 20, border: 0, background: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,.1)', fontSize: 18, fontWeight: 900 }

export function ShopCard({ b }) {
  return (
    <a className="shop press" href={b.href} target="_blank" rel="noopener noreferrer">
      <div className="ph" style={b.img ? { backgroundImage: `url("${b.img}")` } : {}}>{!b.img && 'LAMIDI'}</div>
      <div className="tx">
        {b.role && <span className="eyebrow" style={{ fontSize: 9.5 }}>{b.role}</span>}
        <div style={{ fontSize: 13.5, fontWeight: 800, lineHeight: 1.3 }}>{b.t}</div>
        {b.p && <div className="muted" style={{ fontSize: 12, lineHeight: 1.35 }}>{b.p}</div>}
        <div style={{ marginTop: 'auto', paddingTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 900 }}>{b.price || ''}</span><span style={{ fontSize: 12, fontWeight: 800 }}>Shop ↗</span>
        </div>
      </div>
    </a>
  )
}

export function Finder({ courseIdx, shop }) {
  const [fa, setFa] = useState([])
  const done = FQ.every((_, i) => fa[i] !== undefined)
  const P = (name, role) => ({ t: name, role, href: (shop[name] || {}).href || 'https://lamidibeauty.de/collections/alle-pflege-produkte', img: (shop[name] || {}).img || '', price: (shop[name] || {}).price })
  let res = null
  if (done) {
    const [t, c] = fa, sens = fa[2] === 0
    const SER = ['Bioactive Prebiotics Jelly Serum', 'Retinol Alternative Serum', 'Vitamin C Serum', 'Bioactive Prebiotics Jelly Serum', courseIdx === 1 ? 'Double Hydration Boost Gel' : 'Bioactive Prebiotics Jelly Serum']
    let tip = (courseIdx === 1 ? TIPS_MN : TIPS_AQ)[t]
    if (sens) tip += ' Empfindliche Haut: Intensität und Einwirkzeit reduzieren und vorher einen kleinen Bereich testen.'
    res = { type: TYPE[t] + (sens ? ', empfindlich' : '') + ' · ' + FQ[1].opts[c], tip,
      prods: [P(CLEAN[t][0], 'Reinigung'), P(CLEAN[t][1], 'Toner'), P(c === 2 && !sens ? 'Melanin Balance Dark Spot Care' : SER[c], 'Wirkstoff'), P(CREAM[t], 'Pflege'), P('Sun Protection SPF50 Stick', 'Schutz')] }
  }
  return (
    <div className="gray stack">
      <div><div className="eyebrow">Interaktiv</div><h2 style={{ marginTop: 2 }}>Hauttyp-Finder</h2></div>
      {FQ.map((f, qi) => (
        <div key={qi} className="stack" style={{ gap: 8 }}>
          <div style={{ fontWeight: 800 }}>{qi + 1}. {f.q}</div>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
            {f.opts.map((o, oi) => <button key={oi} className="press" onClick={() => { const n = fa.slice(); n[qi] = oi; setFa(n) }} style={{ borderRadius: 999, border: '1px solid #161616', padding: '8px 13px', fontSize: 13, fontWeight: 700, background: fa[qi] === oi ? '#161616' : '#fff', color: fa[qi] === oi ? '#fff' : '#161616' }}>{o}</button>)}
          </div>
        </div>
      ))}
      {res && (
        <div className="card stack rise" style={{ gap: 12 }}>
          <div><div className="eyebrow">Ergebnis</div><div style={{ fontSize: 18, fontWeight: 900 }}>{res.type}</div></div>
          <p>{res.tip}</p>
          <div className="eyebrow">Passende LAMIDI SKIN Produkte</div>
          <div className="grid2">{res.prods.map((p, i) => <ShopCard key={i} b={p} />)}</div>
          <button className="pill ghost sm press" onClick={() => setFa([])}>Neu starten</button>
        </div>
      )}
    </div>
  )
}

export function FaceMap({ isMN }) {
  const [z, setZ] = useState(0)
  const [rot, setRot] = useState(0)
  const Z = ZONES[z]
  return (
    <div className="gray stack">
      <div><div className="eyebrow">{isMN ? 'Nadeltiefe je Zone' : 'Aufsatz & Führung je Zone'}</div><h2 style={{ marginTop: 2 }}>Gesichts-Map</h2></div>
      <div style={{ display: 'flex', justifyContent: 'center', perspective: 800 }}>
        <div style={{ position: 'relative', width: 260, height: 330, transform: `scale(.92) rotateY(${rot}deg)`, transition: 'transform .6s cubic-bezier(.2,.8,.2,1)' }}>
          <svg width="260" height="330" viewBox="0 0 260 330" style={{ position: 'absolute', inset: 0 }}>
            <path d="M130 30 C75 30 58 80 60 135 C62 190 80 240 130 262 C180 240 198 190 200 135 C202 80 185 30 130 30 Z" fill="#fff" stroke="#161616" strokeWidth="2" />
            <path d="M100 258 L96 312 M160 258 L164 312" stroke="#161616" strokeWidth="2" fill="none" />
            <path d="M60 140 C50 140 48 165 62 170 M200 140 C210 140 212 165 198 170" stroke="#161616" strokeWidth="2" fill="none" />
          </svg>
          {SHAPES.map(([cx, cy, rx, ry, zz], i) => (
            <div key={i} onClick={() => setZ(zz)} style={{ position: 'absolute', left: cx - rx, top: cy - ry, width: rx * 2, height: ry * 2, borderRadius: '50%', background: zz === z ? '#161616' : '#fff', opacity: zz === z ? .85 : .6, border: `1.5px ${zz === z ? 'solid' : 'dashed'} #161616`, cursor: 'pointer' }} />
          ))}
          {TAGPOS.map(([x, y], i) => (
            <div key={i} onClick={() => setZ(i)} style={{ position: 'absolute', left: x - 11, top: y - 11, width: 22, height: 22, borderRadius: 11, background: i === z ? '#161616' : '#fff', color: i === z ? '#fff' : '#161616', border: '1.5px solid #161616', fontSize: 11, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>{i + 1}</div>
          ))}
        </div>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button style={round} className="press" onClick={() => setRot(Math.max(-40, rot - 20))}>‹</button>
        <div className="row" style={{ flex: 1, flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
          {ZONES.map((zz, i) => <button key={i} className="press" onClick={() => setZ(i)} style={{ borderRadius: 999, border: '1px solid #161616', padding: '6px 10px', fontSize: 12, fontWeight: 800, background: i === z ? '#161616' : '#fff', color: i === z ? '#fff' : '#161616' }}>{i + 1} {zz.name}</button>)}
        </div>
        <button style={round} className="press" onClick={() => setRot(Math.min(40, rot + 20))}>›</button>
      </div>
      <div className="card stack" style={{ gap: 6 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}><div style={{ fontSize: 18, fontWeight: 900 }}>{Z.name}</div>{isMN && <span className="badge dark">{Z.d}</span>}</div>
        <p>{isMN ? Z.mn : Z.aq}</p>
        <p className="muted" style={{ fontSize: 14 }}>Achtung: {Z.care}</p>
      </div>
      <p className="muted" style={{ fontSize: 13 }}>{isMN ? 'Richtwerte aus deinem Kurs. Als Kosmetikerin nie tiefer als 0,5 mm.' : 'Richtwerte aus deinem Kurs. Saugkraft immer an die Haut der Kundin anpassen.'}</p>
    </div>
  )
}

export function BeforeAfter() {
  const [v, setV] = useState(50)
  return (
    <div className="gray stack">
      <div><div className="eyebrow">Ergebnisse</div><h2 style={{ marginTop: 2 }}>Vorher / Nachher</h2></div>
      <div style={{ position: 'relative', height: 260, borderRadius: 22, overflow: 'hidden', background: '#d6d2cd' }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#eeece9', fontWeight: 900, letterSpacing: 2 }}>NACHHER</div>
        <div style={{ position: 'absolute', inset: 0, width: `${v}%`, overflow: 'hidden', background: '#cfcac4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, letterSpacing: 2, borderRight: '3px solid #fff' }}>VORHER</div>
      </div>
      <input type="range" min="0" max="100" value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="Vergleich" />
      <div className="row" style={{ gap: 6 }}>
        <button className="pill ghost sm press" style={{ flex: 1 }} onClick={() => setV(100)}>Vorher</button>
        <button className="pill ghost sm press" style={{ flex: 1 }} onClick={() => setV(50)}>Vergleich</button>
        <button className="pill ghost sm press" style={{ flex: 1 }} onClick={() => setV(0)}>Nachher</button>
      </div>
      <p className="muted" style={{ fontSize: 13 }}>Hier kommen deine echten Vorher/Nachher-Fotos hin.</p>
    </div>
  )
}
