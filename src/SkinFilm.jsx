import { useEffect, useRef, useState } from 'react'
import { LAYERS } from './data/courses'

// Photorealistic skin cross-section: looping orbit film, and a second film in which the layers separate.
export default function SkinFilm() {
  const loopRef = useRef(null)
  const openRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [layer, setLayer] = useState(0)

  useEffect(() => {
    const v = open ? openRef.current : loopRef.current
    const other = open ? loopRef.current : openRef.current
    other?.pause()
    if (v) { v.currentTime = 0; v.play().catch(() => {}) }
  }, [open])

  const L = LAYERS[layer]
  const pick = (i) => { setLayer(i); if (!open) setOpen(true) }
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 style={{ margin: 0 }}>Haut in 3D</h2><span className="muted" style={{ fontSize: 12 }}>Aufklappen und Schichten antippen</span>
      </div>
      <div className="skinfilm">
        <video ref={loopRef} src="/video/haut-3d-loop.mp4" poster="/video/haut-3d.jpg" muted playsInline loop autoPlay preload="metadata" style={{ opacity: open ? 0 : 1 }} />
        <video ref={openRef} src="/video/haut-3d-schichten.mp4" muted playsInline preload="none" style={{ opacity: open ? 1 : 0 }} />
        <div className="eyebrow skin3d-tag">{open ? L.short : 'Hautquerschnitt'}</div>
        <button className="pill sm press skin3d-btn" onClick={() => setOpen(!open)}>{open ? 'Zuklappen' : 'Schichten aufklappen'}</button>
      </div>
      <div className="row" style={{ gap: 6 }}>
        {LAYERS.map((l, i) => <button key={i} className="press" onClick={() => pick(i)} style={{ flex: 1, height: 38, borderRadius: 999, border: '1px solid #161616', background: i === layer ? '#161616' : '#fff', color: i === layer ? '#fff' : '#161616', fontSize: 12, fontWeight: 800 }}>{l.short}</button>)}
      </div>
      <div style={{ borderLeft: '3px solid #161616', padding: '2px 0 2px 14px' }}>
        <div style={{ fontSize: 17, fontWeight: 900 }}>{L.name}</div>
        <p>{L.text}</p>
      </div>
    </div>
  )
}
