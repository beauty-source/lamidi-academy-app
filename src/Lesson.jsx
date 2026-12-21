import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import CONTENT from './data/content.json'
import { SKIN_CHAPTERS } from './data/courses'
import { Video, ShopCard, Finder, FaceMap, BeforeAfter } from './Widgets'
const SkinModel = lazy(() => import('./SkinModel'))

export const SHOP = {}
Object.values(CONTENT).forEach(v => v.blocks.forEach(b => { if (b.k === 'shop' && b.href) SHOP[b.t] = b }))

function groupBlocks(blocks) {
  const out = []
  for (const b of blocks) {
    const prev = out[out.length - 1]
    if (b.k === 'shop' && prev && prev.k === 'shops') prev.items.push(b)
    else if (b.k === 'shop') out.push({ k: 'shops', items: [b] })
    else if (b.k === 'plan' && prev && prev.k === 'plans') prev.items.push(b)
    else if (b.k === 'plan') out.push({ k: 'plans', items: [b] })
    else if (b.k === 'card' && prev && prev.k === 'cards') prev.items.push(b)
    else if (b.k === 'card') out.push({ k: 'cards', items: [b] })
    else out.push(b)
  }
  return out
}

export default function Lesson({ course, courseIdx, mi, ci, user, data, go }) {
  const chs = course.modules[mi][1]
  const title = chs[ci]
  const key = course.name + '|' + title
  const content = CONTENT[key] || { goals: [], blocks: [{ k: 'note', t: 'Dieses Kapitel ist noch im Aufbau.' }] }
  const blocks = useMemo(() => groupBlocks(content.blocks), [key])
  const last = ci === chs.length - 1
  const lastMod = mi === course.modules.length - 1
  const top = useRef(null)
  useEffect(() => { window.scrollTo(0, 0) }, [key])

  const next = async () => {
    await data.complete(course.id, title)
    if (!last) go(`/kurs/${course.id}/${mi}/${ci + 1}`)
    else if (!lastMod) go(`/kurs/${course.id}/${mi + 1}/0`)
    else go(`/zertifikat/${course.id}`)
  }
  const nextLabel = !last ? 'Zum nächsten Kapitel' : !lastMod ? `Weiter mit Modul ${mi + 2}` : 'Schulung abschließen'

  return (
    <div className="stack" ref={top} style={{ gap: 18 }}>
      <button className="pill ghost sm press" style={{ alignSelf: 'flex-start' }} onClick={() => go(`/kurs/${course.id}`)}>‹ {course.name}</button>
      <div className="stack rise" style={{ gap: 10 }}>
        <div className="eyebrow">Modul {mi + 1} · Kapitel {ci + 1} von {chs.length}</div>
        <div className="segs">{chs.map((_, i) => <i key={i} className={i <= ci ? 'on' : ''} />)}</div>
        <h1>{title}</h1>
      </div>
      {content.goals.length > 0 && (
        <div className="goals rise">
          <div className="eyebrow" style={{ color: '#bdb8b2' }}>Lernziele</div>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{content.goals.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </div>
      )}
      {blocks.map((b, i) => <Block key={i} b={b} course={course} courseIdx={courseIdx} title={title} data={data} />)}
      {SKIN_CHAPTERS.includes(title) && <Suspense fallback={<div className="skin3d" />}><SkinModel /></Suspense>}
      <Notes data={data} course={course} title={title} />
      <Ask data={data} course={course} title={title} />
      <button className="pill press" style={{ height: 56, fontSize: 16 }} onClick={next}>{nextLabel} →</button>
    </div>
  )
}

function Block({ b, course, courseIdx, title, data }) {
  switch (b.k) {
    case 'h2': return <h2>{b.t}</h2>
    case 'h3': return <h3>{b.t}</h3>
    case 'p': return <p>{b.t}</p>
    case 'ul': return <ul className="list">{b.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    case 'img': return <img src={b.img} alt="" loading="lazy" style={{ borderRadius: 22, width: '100%' }} />
    case 'v': return <Video id={b.id} title={b.t} />
    case 'note': return <div style={{ border: '1.5px dashed #b9b4ae', borderRadius: 20, padding: '14px 16px', fontSize: 14, lineHeight: 1.5, color: '#5e5a56' }}>{b.t}</div>
    case 'warn': return (
      <div style={{ background: '#161616', color: '#fff', borderRadius: 22, padding: 16 }}>
        <div style={{ fontWeight: 900, marginBottom: 4 }}>⚠ {b.t}</div><div style={{ fontSize: 15, lineHeight: 1.55, color: '#e8e5e1' }}>{b.p}</div>
      </div>)
    case 'pdf': return (
      <a className="card row press" href={b.href} {...(b.href.startsWith("#") ? {} : { target: "_blank", rel: "noopener" })} style={{ textDecoration: 'none', gap: 14 }}>
        <div style={{ width: 44, height: 52, borderRadius: 10, background: '#161616', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, flex: 'none' }}>PDF</div>
        <div style={{ flex: 1 }}><div style={{ fontWeight: 800, lineHeight: 1.3 }}>{b.t}</div><div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>Öffnen, speichern oder drucken</div></div>
        <span style={{ fontWeight: 900 }}>↗</span>
      </a>)
    case 'cards': return (
      <div className="stack" style={{ gap: 10 }}>
        {b.items.map((c, i) => (
          <div key={i} className="card row" style={{ gap: 14, alignItems: 'flex-start' }}>
            {c.img && <img src={c.img} alt="" loading="lazy" style={{ width: c.icon ? 44 : 84, height: c.icon ? 44 : 84, objectFit: c.icon ? 'contain' : 'cover', borderRadius: 14, flex: 'none' }} />}
            <div style={{ flex: 1 }}>{c.t && <div style={{ fontWeight: 900, marginBottom: 3 }}>{c.t}</div>}{c.p && <p style={{ fontSize: 14.5 }}>{c.p}</p>}</div>
          </div>
        ))}
      </div>)
    case 'shops': return <div className="grid2">{b.items.map((s, i) => <ShopCard key={i} b={s} />)}</div>
    case 'plans': return (
      <div className="card" style={{ padding: '6px 12px' }}>
        <table className="plan"><tbody>{b.items.map((r, i) => <tr key={i}><td>{r.t}</td><td><div style={{ fontWeight: 700 }}>{r.w}</div><div className="muted">{r.m}</div></td></tr>)}</tbody></table>
      </div>)
    case 'check': return <Check b={b} course={course} title={title} data={data} />
    case 'checkreset': return <button className="pill light sm press" onClick={() => data.resetChecks(`${course.id}|${title}|`)}>↺ Neue Kundin: alles zurücksetzen</button>
    case 'finder': return <Finder courseIdx={courseIdx} shop={SHOP} />
    case 'face': return <FaceMap isMN={courseIdx === 1} />
    case 'ba': return <BeforeAfter />
    default: return null
  }
}

function Check({ b, course, title, data }) {
  const pre = `${course.id}|${title}|${b.id}|`
  const done = b.items.filter((_, j) => data.checks[pre + j]).length
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
        <div style={{ fontWeight: 900, fontSize: 16 }}>{b.t}</div><span className={'badge' + (done === b.items.length ? ' dark' : '')}>{done} / {b.items.length}</span>
      </div>
      {b.items.map((t, j) => {
        const on = !!data.checks[pre + j]
        return (
          <button key={j} className="chk" onClick={() => data.toggleCheck(pre + j, !on)}>
            <span className={'box' + (on ? ' on' : '')}>{on ? '✓' : ''}</span>
            <span style={{ textDecoration: on ? 'line-through' : 'none', color: on ? '#8a857f' : '#161616' }}>{t}</span>
          </button>)
      })}
    </div>
  )
}

function Notes({ data, course, title }) {
  const k = course.id + '|' + title
  const [v, setV] = useState(data.notes[k] || '')
  const [state, setState] = useState('Wird automatisch gespeichert')
  const t = useRef(null)
  useEffect(() => { setV(data.notes[k] || ''); setState('Wird automatisch gespeichert') }, [k])
  const change = (e) => {
    const val = e.target.value; setV(val); setState('Speichert …')
    clearTimeout(t.current)
    t.current = setTimeout(async () => { const ok = await data.saveNote(course.id, title, val); setState(ok ? 'Gespeichert ✓' : 'Nicht gespeichert, bitte erneut versuchen') }, 700)
  }
  return (
    <div className="card stack" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><div style={{ fontWeight: 900, fontSize: 16 }}>Meine Notizen</div><span className="muted" style={{ fontSize: 11, fontWeight: 800 }}>{state}</span></div>
      <textarea rows={4} value={v} onChange={change} placeholder="Was willst du dir zu diesem Kapitel merken?" />
    </div>
  )
}

function Ask({ data, course, title }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const mine = data.questions.filter(q => q.course_id === course.id && q.chapter_key === title)
  const send = async () => {
    if (!text.trim()) return
    const ok = await data.ask(course.id, title, text.trim())
    if (ok) { setSent(true); setText(''); setErr('') } else setErr('Das hat nicht geklappt. Bitte versuch es noch einmal.')
  }
  return (
    <div className="gray stack" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: 22, background: '#161616 url(https://vz-ef0ada87-ac7.b-cdn.net/5ff08db5-8e01-4411-a151-276ccc46ec5e/thumbnail.jpg) center 20%/cover', flex: 'none' }} />
        <div style={{ flex: 1 }}><div style={{ fontWeight: 900 }}>Frage an Patricia</div><div className="muted" style={{ fontSize: 13 }}>Etwas unklar? Patricia antwortet dir hier in der App.</div></div>
      </div>
      {mine.map(q => (
        <div key={q.id} className="card" style={{ padding: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Du: {q.body}</div>
          <div className="muted" style={{ fontSize: 14, marginTop: 6 }}>{q.answer ? <>Patricia: {q.answer}</> : 'Noch keine Antwort. Du siehst sie hier, sobald Patricia geantwortet hat.'}</div>
        </div>
      ))}
      {!open && <button className="pill light sm press" onClick={() => { setOpen(true); setSent(false) }}>Frage stellen</button>}
      {open && !sent && (
        <>
          <textarea rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="Deine Frage zu diesem Kapitel" style={{ background: '#fff' }} />
          {err && <div style={{ color: '#b3261e', fontSize: 13 }}>{err}</div>}
          <div className="row"><button className="pill sm press" onClick={send} style={{ flex: 1 }}>Senden</button><button className="pill ghost sm press" onClick={() => setOpen(false)}>Abbrechen</button></div>
        </>
      )}
      {open && sent && <div className="card" style={{ padding: 12, fontWeight: 700 }}>Danke! Deine Frage ist bei Patricia angekommen. ✓</div>}
    </div>
  )
}
