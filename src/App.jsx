import { useCallback, useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { COURSES, allChapters, PACK, PRAXIS_PLAN, DISCOUNT_CODE, COMBO, RENEW } from './data/courses'
import Lesson from './Lesson'
import { Video } from './Widgets'
import CONTENT from './data/content.json'

function useRoute() {
  const get = () => (window.location.hash.replace(/^#/, '') || '/')
  const [r, setR] = useState(get)
  useEffect(() => { const f = () => setR(get()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  return [r, (p) => { window.location.hash = p }]
}

function useData(user) {
  const [state, setState] = useState({ loading: true, enrolled: [], expired: {}, until: {}, progress: {}, notes: {}, checks: {}, questions: [], profile: null, certs: {} })
  const load = useCallback(async () => {
    if (!user) return
    const [e, p, n, c, q, pr, ce] = await Promise.all([
      supabase.from('enrollments').select('course_id,expires_at').eq('user_id', user.id),
      supabase.from('progress').select('course_id,chapter_key').eq('user_id', user.id),
      supabase.from('notes').select('course_id,chapter_key,body').eq('user_id', user.id),
      supabase.from('checklist_state').select('item_key,checked').eq('user_id', user.id),
      supabase.from('questions').select('*').eq('user_id', user.id).order('created_at'),
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('certificates').select('*').eq('user_id', user.id)
    ])
    const progress = {}; (p.data || []).forEach(r => { (progress[r.course_id] ||= new Set()).add(r.chapter_key) })
    const notes = {}; (n.data || []).forEach(r => { notes[r.course_id + '|' + r.chapter_key] = r.body })
    const checks = {}; (c.data || []).forEach(r => { if (r.checked) checks[r.item_key] = true })
    const certs = {}; (ce.data || []).forEach(r => { certs[r.course_id] = r })
    const now = Date.now(), until = {}, expired = {}
    ;(e.data || []).forEach(r => { const t = new Date(r.expires_at).getTime(); if (t > now) until[r.course_id] = t; else expired[r.course_id] = t })
    setState({ loading: false, enrolled: Object.keys(until), until, expired, progress, notes, checks, questions: q.data || [], profile: pr.data, certs })
  }, [user])
  useEffect(() => { load() }, [load])

  const api = {
    ...state, reload: load,
    complete: async (course, chapter) => {
      setState(s => { const progress = { ...s.progress }; progress[course] = new Set(progress[course] || []); progress[course].add(chapter); return { ...s, progress } })
      await supabase.from('progress').upsert({ user_id: user.id, course_id: course, chapter_key: chapter }, { onConflict: 'user_id,course_id,chapter_key', ignoreDuplicates: true })
    },
    saveNote: async (course, chapter, body) => {
      setState(s => ({ ...s, notes: { ...s.notes, [course + '|' + chapter]: body } }))
      const { error } = await supabase.from('notes').upsert({ user_id: user.id, course_id: course, chapter_key: chapter, body, updated_at: new Date().toISOString() }, { onConflict: 'user_id,course_id,chapter_key' })
      return !error
    },
    toggleCheck: async (key, on) => {
      setState(s => { const checks = { ...s.checks }; if (on) checks[key] = true; else delete checks[key]; return { ...s, checks } })
      await supabase.from('checklist_state').upsert({ user_id: user.id, item_key: key, checked: on, updated_at: new Date().toISOString() }, { onConflict: 'user_id,item_key' })
    },
    resetChecks: async (prefix) => {
      setState(s => { const checks = {}; Object.keys(s.checks).forEach(k => { if (!k.startsWith(prefix)) checks[k] = true }); return { ...s, checks } })
      await supabase.from('checklist_state').delete().eq('user_id', user.id).like('item_key', prefix.replace(/[%_]/g, '\\$&') + '%')
    },
    ask: async (course, chapter, body) => {
      const { data, error } = await supabase.from('questions').insert({ user_id: user.id, course_id: course, chapter_key: chapter, body }).select().single()
      if (!error) setState(s => ({ ...s, questions: [...s.questions, data] }))
      return !error
    },
    issueCert: async (course) => {
      const { data, error } = await supabase.rpc('issue_certificate', { p_course: course })
      if (!error && data) setState(s => ({ ...s, certs: { ...s.certs, [course]: data } }))
      return data
    }
  }
  return api
}

export default function App() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <div className="app"><Top /></div>
  if (!session) return <Login />
  return <Main user={session.user} />
}

function Top({ right }) {
  return (
    <div className="top">
      <a className="logo" href="#/"><b>LAMIDI</b><span>BEAUTY ACADEMY</span></a>
      {right}
    </div>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(0)
  const [code, setCode] = useState('')
  const [codeErr, setCodeErr] = useState('')
  const [checking, setChecking] = useState(false)
  const verify = async (e) => {
    e.preventDefault(); if (checking) return; setChecking(true); setCodeErr('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' })
    setChecking(false)
    if (error) setCodeErr('Der Code stimmt nicht oder ist abgelaufen. Fordere sonst einen neuen an.')
  }
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(t) }, [wait])
  const send = async (e) => {
    e.preventDefault(); if (busy || wait > 0) return; setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } })
    setBusy(false); setWait(60)
    if (error) setErr(error.message.includes('rate') ? 'Zu viele Versuche. Bitte warte ein paar Minuten.' : error.status >= 500 ? 'Der Mailversand klappt gerade nicht. Bitte versuch es gleich noch einmal.' : 'Das hat nicht geklappt. Prüf bitte deine E-Mail-Adresse.')
    else setSent(true)
  }
  return (
    <div className="app login">
      <Top />
      <div className="stack rise" style={{ gap: 20, paddingTop: 20 }}>
        <Intro />
        {!sent ? (
          <form className="stack" onSubmit={send}>
            <p>Gib die E-Mail-Adresse ein, mit der du deine Schulung gekauft hast. Wir schicken dir einen Anmelde-Link, ganz ohne Passwort.</p>
            <input type="email" required autoComplete="email" placeholder="deine@email.de" value={email} onChange={e => setEmail(e.target.value)} />
            {err && <div style={{ color: '#b3261e', fontSize: 14 }}>{err}</div>}
            <button className="pill press" disabled={busy || wait > 0} style={{ height: 54 }}>{busy ? 'Mail ist unterwegs …' : wait > 0 ? `Neuer Versuch in ${wait} s` : 'Anmelde-Link schicken'}</button>
          </form>
        ) : (
          <div className="card stack" style={{ gap: 10 }}>
            <div style={{ fontSize: 20, fontWeight: 900 }}>Schau in dein Postfach ✉</div>
            <p>Wir haben dir eine E-Mail an <b>{email}</b> geschickt. Tipp auf den Link darin, dann bist du drin. Schau auch im Spam-Ordner nach.</p>
            <form className="stack" style={{ gap: 8 }} onSubmit={verify}>
              <p style={{ fontSize: 14 }}>Oder gib hier den Code aus der E-Mail ein:</p>
              <input inputMode="numeric" autoComplete="one-time-code" placeholder="123456" maxLength={8} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} style={{ letterSpacing: 6, fontSize: 22, textAlign: 'center' }} />
              {codeErr && <div style={{ color: '#b3261e', fontSize: 14 }}>{codeErr}</div>}
              <button className="pill press" disabled={code.length < 6 || checking} style={{ height: 50 }}>{checking ? 'Wird geprüft …' : 'Mit Code anmelden'}</button>
            </form>
            <button className="pill ghost sm press" onClick={() => { setSent(false); setCode(''); setCodeErr('') }}>Andere E-Mail-Adresse</button>
          </div>
        )}
        <p className="muted" style={{ fontSize: 13, textAlign: 'center' }}>Noch keine Schulung? <a href="https://lamidibeauty.de" target="_blank" rel="noopener">Zum LAMIDI Shop</a></p>
      </div>
    </div>
  )
}

function Main({ user }) {
  const [route, go] = useRoute()
  const data = useData(user)
  const parts = route.split('/').filter(Boolean)
  let screen = null, tab = 'home'
  const ci = (id) => COURSES.findIndex(c => c.id === id)
  if (data.loading) screen = <div className="muted" style={{ padding: 40, textAlign: 'center' }}>Lädt …</div>
  else if (parts[0] === 'kurs' && ci(parts[1]) >= 0) {
    const idx = ci(parts[1]), c = COURSES[idx]
    if (!data.enrolled.includes(c.id) && !data.profile?.is_admin) screen = <Locked c={c} go={go} expired={data.expired[c.id]} />
    else if (parts.length >= 4) { tab = 'lesson'; screen = <Lesson course={c} courseIdx={idx} mi={+parts[2] || 0} ci={+parts[3] || 0} user={user} data={data} go={go} /> }
    else screen = <Course c={c} data={data} go={go} />
  } else if (parts[0] === 'zertifikat' && ci(parts[1]) >= 0) screen = <Certificate c={COURSES[ci(parts[1])]} data={data} go={go} user={user} />
  else if (parts[0] === 'druck' && ci(parts[1]) >= 0) screen = <PrintPlan c={COURSES[ci(parts[1])]} go={go} />
  else if (parts[0] === 'praxis') screen = <Praxis data={data} />
  else if (parts[0] === 'admin' && data.profile?.is_admin) screen = <Admin go={go} />
  else screen = <Home data={data} go={go} user={user} />

  const resume = () => {
    const c = COURSES.find(c => data.enrolled.includes(c.id)) || COURSES[0]
    const chs = allChapters(c), done = data.progress[c.id] || new Set()
    const n = chs.find(x => !done.has(x.title)) || chs[0]
    go(`/kurs/${c.id}/${n.mi}/${n.ci}`)
  }
  const curCourse = parts[0] === 'kurs' && ci(parts[1]) >= 0 ? COURSES[ci(parts[1])] : null
  const canSee = curCourse && (data.enrolled.includes(curCourse.id) || data.profile?.is_admin)
  return (
    <div className="app shell">
      <Side tab={tab} route={route} parts={parts} course={canSee ? curCourse : null} data={data} go={go} resume={resume} />
      <div className="main">
      <Top right={<button className="pill ghost sm press" onClick={() => supabase.auth.signOut()}>Abmelden</button>} />
      {screen}
      </div>
      <nav className="nav noprint">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => go('/')}><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" /></svg>Kurse</button>
        <button className={tab === 'lesson' ? 'on' : ''} onClick={resume}><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>Lernen</button>
      </nav>
    </div>
  )
}

function Side({ tab, route, parts, course, data, go, resume }) {
  const done = course ? (data.progress[course.id] || new Set()) : null
  const item = (on, label, onClick, icon) => <button className={'sideitem press' + (on ? ' on' : '')} onClick={onClick}>{icon}<span>{label}</span></button>
  return (
    <aside className="side noprint">
      <a className="logo" href="#/" style={{ padding: '22px 6px 18px' }}><b>LAMIDI</b><span>BEAUTY ACADEMY</span></a>
      {item(tab === 'home' && !parts[0], 'Meine Kurse', () => go('/'), <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" /></svg>)}
      {item(false, 'Weiterlernen', resume, <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>)}
      {item(parts[0] === 'praxis', 'Praxistag', () => go('/praxis'), <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>)}
      {course && (
        <div className="outline">
          <button className="eyebrow" style={{ border: 0, background: 'none', padding: '0 6px', textAlign: 'left' }} onClick={() => go(`/kurs/${course.id}`)}>{course.name} · {Math.round(pctOf(course, data) * 100)}%</button>
          {course.modules.map(([m, chs], mi) => (
            <div key={mi} className="omod">
              <div className="otitle"><b>0{mi + 1}</b> {m}</div>
              {chs.map((t, ci) => {
                const on = parts[2] !== undefined && +parts[2] === mi && +parts[3] === ci, d = done.has(t)
                return <button key={ci} className={'ochap' + (on ? ' on' : '')} onClick={() => go(`/kurs/${course.id}/${mi}/${ci}`)}><span className={'odot' + (d ? ' d' : '')}>{d ? '✓' : ''}</span>{t}</button>
              })}
            </div>
          ))}
          <button className={'ochap' + (parts[0] === 'zertifikat' ? ' on' : '')} onClick={() => go(`/zertifikat/${course.id}`)}><span className="odot">★</span>Zertifikat</button>
        </div>
      )}
    </aside>
  )
}

function Ring({ pct, size = 58, dark }) {
  const r = 26, C = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" style={{ flex: 'none' }}>
      <circle cx="30" cy="30" r={r} fill="none" stroke={dark ? 'rgba(255,255,255,.2)' : '#e2dfdb'} strokeWidth="5" />
      <circle cx="30" cy="30" r={r} fill="none" stroke={dark ? '#fff' : '#161616'} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(C * pct).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90 30 30)" />
      <text x="30" y="34" textAnchor="middle" fontSize="13" fontWeight="900" fill={dark ? '#fff' : '#161616'}>{Math.round(pct * 100)}%</text>
    </svg>
  )
}
const pctOf = (c, data) => { const all = allChapters(c); const d = data.progress[c.id] || new Set(); return all.filter(x => d.has(x.title)).length / all.length }

function Intro({ greeting, children }) {
  return (
    <div className="intro rise">
      <div className="stack" style={{ gap: 14 }}>
        <div className="eyebrow">{greeting || 'Beauty als Beruf'}</div>
        <h1>Werde Teil der <em>Lamidi Beauty Academy</em> und starte deine Karriere mit Aquafacial &amp; Microneedling.</h1>
        <p className="quote">„Deine Träume verdienen es, <b>Realität zu werden</b>. Ich bin hier, um dich Schritt für Schritt auf deinem Weg zu unterstützen.“</p>
        <div className="who">
          <img src="/img/patricia.jpg" alt="Patricia Lamidi" />
          <div><div style={{ fontWeight: 900 }}>Patricia Lamidi</div><div className="muted" style={{ fontSize: 14 }}>Inhaberin der Lamidi Beauty Academy</div></div>
        </div>
        {children}
      </div>
      <img className="photo" src="/img/academy-cover-clean.jpg" alt="Lamidi Beauty Academy" />
    </div>
  )
}

function Home({ data, go, user }) {
  const h = new Date().getHours()
  const hello = h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend'
  const name = data.profile?.full_name ? ', ' + data.profile.full_name.split(' ')[0] : ''
  const doneCount = Object.values(data.progress).reduce((a, s) => a + s.size, 0)
  return (
    <div className="stack" style={{ gap: 18 }}>
      <Intro greeting={`${hello}${name}`} />
      <div className="grid2 rise">
        <div className="gray"><div style={{ fontSize: 28, fontWeight: 900 }}>{doneCount}</div><div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Kapitel geschafft</div></div>
        <button className="gray press" onClick={() => go('/praxis')} style={{ border: 0, textAlign: 'left' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#161616" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
          <div style={{ fontWeight: 900, marginTop: 6 }}>Praxistag</div><div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>10–15 Uhr · Düsseldorf</div>
        </button>
      </div>
      <h2>Meine Schulungen</h2>
      <div className="courses">
      {COURSES.map(c => {
        const own = data.enrolled.includes(c.id) || data.profile?.is_admin
        const pct = pctOf(c, data)
        return (
          <button key={c.id} className="press rise" onClick={() => go(`/kurs/${c.id}`)} style={{ border: 0, textAlign: 'left', background: own ? '#161616' : '#fff', color: own ? '#fff' : '#161616', borderRadius: 28, padding: 18, position: 'relative', outline: own ? 0 : '1px solid #e2dfdb' }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="eyebrow" style={{ color: own ? '#bdb8b2' : undefined }}>4 Module · Praxistag</div>
                <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: -.5, marginTop: 4 }}>{c.name}</div>
              </div>
              {own ? <Ring pct={pct} dark /> : <span className="badge">{data.expired[c.id] ? '⏳ Abgelaufen' : '🔒 Nicht gebucht'}</span>}
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.5, marginTop: 8, opacity: .8 }}>{c.intro}</div>
            {own && data.until[c.id] && <div style={{ fontSize: 12, marginTop: 8, opacity: .65, fontWeight: 700 }}>Zugang bis {fmtDate(data.until[c.id])}{data.until[c.id] - Date.now() < 30 * 864e5 ? ' · bald verlängern' : ''}</div>}
            <div style={{ marginTop: 12, fontWeight: 800, fontSize: 14 }}>{own ? (pct > 0 ? 'Weiterlernen →' : 'Jetzt starten →') : data.expired[c.id] ? 'Verlängern →' : 'Mehr erfahren →'}</div>
          </button>
        )
      })}
      </div>
      {data.profile?.is_admin && <button className="pill light press" onClick={() => go('/admin')}>Admin: Freischalten & Fragen</button>}
    </div>
  )
}

function Locked({ c, go, expired }) {
  if (expired) return (
    <div className="stack rise" style={{ gap: 16 }}>
      <button className="pill ghost sm press" style={{ alignSelf: 'flex-start' }} onClick={() => go('/')}>‹ Kurse</button>
      <h1>{c.name}</h1>
      <div className="card stack" style={{ gap: 10 }}>
        <div style={{ fontWeight: 900, fontSize: 18 }}>⏳ Dein Zugang ist am {fmtDate(expired)} abgelaufen</div>
        <p>Dein Online-Zugang gilt immer 12 Monate. Verlängere ihn um 30 Tage, 6 Monate oder 12 Monate, dann sind alle Inhalte, deine Notizen und dein Fortschritt sofort wieder da.</p>
        <a className="pill press" href={RENEW.shop} target="_blank" rel="noopener">Zugang verlängern{RENEW.price ? ` · ${RENEW.price}` : ''} ↗</a>
      </div>
    </div>
  )
  return (
    <div className="stack rise" style={{ gap: 16 }}>
      <button className="pill ghost sm press" style={{ alignSelf: 'flex-start' }} onClick={() => go('/')}>‹ Kurse</button>
      <h1>{c.name}</h1>
      <p>{c.intro}</p>
      <Video id={c.introVideo} title={c.introTitle} />
      <div className="card stack" style={{ gap: 10 }}>
        <div style={{ fontWeight: 900, fontSize: 18 }}>🔒 Diese Schulung hast du noch nicht gebucht</div>
        <p>Buch sie im LAMIDI Shop mit derselben E-Mail-Adresse. Danach ist sie hier automatisch freigeschaltet.</p>
        <a className="pill press" href={c.shop} target="_blank" rel="noopener">Schulung inkl. Praxistag · {c.price} ↗</a>
        <a className="pill ghost press" href={COMBO.shop} target="_blank" rel="noopener">Online-Kombi Aquafacial & Microneedling · {COMBO.price} ↗</a>
      </div>
    </div>
  )
}

function Course({ c, data, go }) {
  const done = data.progress[c.id] || new Set()
  const all = allChapters(c)
  const nextCh = all.find(x => !done.has(x.title))
  return (
    <div className="stack" style={{ gap: 18 }}>
      <button className="pill ghost sm press" style={{ alignSelf: 'flex-start' }} onClick={() => go('/')}>‹ Kurse</button>
      <div className="row rise" style={{ justifyContent: 'space-between' }}><h1>{c.name}</h1><Ring pct={pctOf(c, data)} /></div>
      <p className="rise">{c.intro}</p>
      <Video id={c.introVideo} title={c.introTitle} />
      {nextCh && <button className="pill press" style={{ height: 54 }} onClick={() => go(`/kurs/${c.id}/${nextCh.mi}/${nextCh.ci}`)}>{done.size ? 'Weiter: ' + nextCh.title : 'Kurs starten'} →</button>}
      {c.modules.map(([m, chs], mi) => {
        const n = chs.filter(t => done.has(t)).length
        return (
          <div key={mi} className="card rise">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <div className="row" style={{ gap: 12 }}><span style={{ fontSize: 28, fontWeight: 900, color: n ? '#161616' : '#d6d2cd' }}>0{mi + 1}</span><div style={{ fontWeight: 900, fontSize: 17 }}>{m}</div></div>
              <span className={'badge' + (n === chs.length ? ' dark' : '')}>{n === chs.length ? 'Fertig' : `${n} / ${chs.length}`}</span>
            </div>
            {chs.map((t, ci) => {
              const d = done.has(t), now = nextCh && nextCh.mi === mi && nextCh.ci === ci
              return (
                <button key={ci} className="chk" onClick={() => go(`/kurs/${c.id}/${mi}/${ci}`)}>
                  <span className={'box' + (d ? ' on' : '')} style={{ borderRadius: 12, borderColor: d || now ? '#161616' : '#d6d2cd' }}>{d ? '✓' : ci + 1}</span>
                  <span style={{ flex: 1, fontWeight: now ? 800 : 400 }}>{t}</span>{now && <span style={{ fontSize: 12, fontWeight: 800 }}>Weiter</span>}
                </button>)
            })}
          </div>)
      })}
      <button className="card row press" onClick={() => go(`/zertifikat/${c.id}`)} style={{ textAlign: 'left', gap: 12 }}>
        <span className="box" style={{ borderRadius: 12 }}>★</span><span style={{ flex: 1, fontWeight: 800 }}>Zertifikat</span><span className="muted" style={{ fontSize: 13 }}>{all.length - done.size > 0 ? `noch ${all.length - [...done].filter(t => all.some(x => x.title === t)).length} Kapitel` : 'bereit'}</span>
      </button>
    </div>
  )
}

function Certificate({ c, data, go, user }) {
  const all = allChapters(c), done = data.progress[c.id] || new Set()
  const missing = all.filter(x => !done.has(x.title))
  const cert = data.certs[c.id]
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const other = COURSES.find(x => x.id !== c.id)
  useEffect(() => { if (!missing.length && !cert && !busy) { setBusy(true); data.issueCert(c.id).finally(() => setBusy(false)) } }, [missing.length, cert])
  if (missing.length) return (
    <div className="stack rise" style={{ gap: 16 }}>
      <button className="pill ghost sm press" style={{ alignSelf: 'flex-start' }} onClick={() => go(`/kurs/${c.id}`)}>‹ {c.name}</button>
      <h1>Fast geschafft</h1>
      <p>Dein Zertifikat bekommst du, sobald du alle Kapitel abgeschlossen hast. Es fehlen noch {missing.length}:</p>
      <div className="card">{missing.map((x, i) => <button key={i} className="chk" onClick={() => go(`/kurs/${c.id}/${x.mi}/${x.ci}`)}><span className="box" style={{ borderRadius: 12 }} />{x.title}</button>)}</div>
    </div>
  )
  const name = data.profile?.full_name
  if (!name) return (
    <div className="stack rise" style={{ gap: 16 }}>
      <h1>Geschafft! 🎉</h1>
      <p>Du hast alle Kapitel abgeschlossen. Trag noch deinen Namen ein, dann erscheint er auf deinem Zertifikat.</p>
      <NameForm data={data} user={user} />
    </div>
  )
  return (
    <div className="stack rise" style={{ gap: 18 }}>
      <h1 className="noprint">Geschafft! 🎉</h1>
      <div style={{ background: '#fff', border: '1px solid #161616', borderRadius: 8, padding: '34px 22px', textAlign: 'center', outline: '6px solid #fff', boxShadow: '0 0 0 7px #161616' }}>
        <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: 2 }}>LAMIDI BEAUTY ACADEMY</div>
        <div className="eyebrow" style={{ marginTop: 18 }}>Zertifikat</div>
        <div style={{ fontSize: 14, marginTop: 14 }}>Hiermit wird bestätigt, dass</div>
        <div style={{ fontSize: 26, fontWeight: 900, margin: '8px 0', wordBreak: 'break-word' }}>{name}</div>
        <div style={{ fontSize: 14 }}>die Online-Schulung</div>
        <div style={{ fontSize: 22, fontWeight: 900, margin: '6px 0 14px' }}>{c.name}</div>
        <div style={{ fontSize: 14 }}>erfolgreich abgeschlossen hat.</div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 28, fontSize: 12 }}>
          <div style={{ textAlign: 'left' }}><div style={{ fontWeight: 800 }}>{cert ? new Date(cert.issued_at).toLocaleDateString('de-DE') : '…'}</div><div className="muted">Datum</div></div>
          <div style={{ textAlign: 'center' }}><div style={{ fontFamily: 'cursive', fontSize: 20 }}>Patricia Lamidi</div><div className="muted">Trainerin</div></div>
          <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 800 }}>{cert?.number || '…'}</div><div className="muted">Nr.</div></div>
        </div>
      </div>
      <button className="pill press noprint" onClick={() => window.print()}>Als PDF speichern oder drucken</button>
      <div className="goals noprint stack" style={{ gap: 8 }}>
        <div className="eyebrow" style={{ color: '#bdb8b2' }}>Dein Absolventinnen-Rabatt</div>
        <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 2 }}>{DISCOUNT_CODE}</div>
        <div style={{ fontSize: 14, color: '#e8e5e1' }}>Gilt im LAMIDI Shop für Geräte und Pflegeprodukte.</div>
        <div className="row"><button className="pill sm press" style={{ background: '#fff', color: '#161616' }} onClick={() => { navigator.clipboard?.writeText(DISCOUNT_CODE); setCopied(true) }}>{copied ? 'Kopiert ✓' : 'Kopieren'}</button><a className="pill sm press" style={{ border: '1px solid #fff' }} href="https://lamidibeauty.de" target="_blank" rel="noopener">Zum Shop ↗</a></div>
      </div>
      <button className="card press noprint" onClick={() => go(`/kurs/${other.id}`)} style={{ textAlign: 'left' }}>
        <div className="eyebrow">Deine nächste Schulung</div>
        <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4 }}>{other.name}</div>
        <p style={{ marginTop: 4 }}>{other.id === 'microneedling' ? 'Die perfekte Ergänzung: Aquafacial reinigt, Microneedling baut Kollagen auf.' : 'Die perfekte Ergänzung: Aquafacial als Vorbereitung und Pflege rund ums Needling.'}</p>
      </button>
    </div>
  )
}

function NameForm({ data, user }) {
  const [v, setV] = useState('')
  const save = async () => { if (!v.trim()) return; await supabase.from('profiles').update({ full_name: v.trim() }).eq('id', user.id); data.reload() }
  return (
    <div className="card stack noprint" style={{ gap: 8 }}>
      <div style={{ fontWeight: 900 }}>Wie soll dein Name auf dem Zertifikat stehen?</div>
      <input type="text" value={v} onChange={e => setV(e.target.value)} placeholder="Vorname Nachname" />
      <button className="pill sm press" onClick={save}>Speichern</button>
    </div>
  )
}

function Praxis({ data }) {
  const done = PACK.filter((_, j) => data.checks['praxis|' + j]).length
  return (
    <div className="stack rise" style={{ gap: 18 }}>
      <div className="eyebrow">Vor Ort</div>
      <h1>Dein Praxistag</h1>
      <div className="goals stack" style={{ gap: 10 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}><div><div style={{ fontSize: 12, opacity: .7 }}>Termin</div><div style={{ fontWeight: 900, fontSize: 18 }}>Nach Absprache</div></div><div style={{ textAlign: 'right' }}><div style={{ fontSize: 12, opacity: .7 }}>Zeit</div><div style={{ fontWeight: 900, fontSize: 18 }}>10–15 Uhr</div></div></div>
        <div><div style={{ fontSize: 12, opacity: .7 }}>Ort</div><div style={{ fontWeight: 900, fontSize: 17 }}>LAMIDI Studio</div><div style={{ color: '#e8e5e1' }}>Konkordiastraße 23, 40219 Düsseldorf</div></div>
        <div className="row"><a className="pill sm press" style={{ background: '#fff', color: '#161616' }} href="https://www.google.com/maps/search/?api=1&query=Konkordiastra%C3%9Fe%2023%2C%2040219%20D%C3%BCsseldorf" target="_blank" rel="noopener">Route planen ↗</a><a className="pill sm press" style={{ border: '1px solid #fff' }} href="https://lamidibeauty.de/pages/contact" target="_blank" rel="noopener">Termin anfragen ↗</a></div>
      </div>
      <h2>Ablauf</h2>
      <div className="card">{PRAXIS_PLAN.map(([t, d], i) => <div key={i} className="row" style={{ padding: '10px 0', borderTop: i ? '1px solid #e2dfdb' : 0, alignItems: 'flex-start' }}><span style={{ fontWeight: 900, width: 56 }}>{t}</span><span style={{ flex: 1, lineHeight: 1.45 }}>{d}</span></div>)}</div>
      <div className="row" style={{ justifyContent: 'space-between' }}><h2>Packliste</h2><span className="badge">{done} / {PACK.length}</span></div>
      <div className="card">{PACK.map((t, j) => { const on = !!data.checks['praxis|' + j]; return <button key={j} className="chk" onClick={() => data.toggleCheck('praxis|' + j, !on)}><span className={'box' + (on ? ' on' : '')}>{on ? '✓' : ''}</span><span style={{ textDecoration: on ? 'line-through' : 'none' }}>{t}</span></button> })}</div>
    </div>
  )
}

function GrantForm() {
  const [email, setEmail] = useState('')
  const [course, setCourse] = useState({ aquafacial: true, microneedling: false })
  const [mail, setMail] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault(); setMsg('')
    const ids = Object.keys(course).filter(k => course[k])
    if (!ids.length) return setMsg('Bitte mindestens einen Kurs wählen.')
    setBusy(true)
    for (const id of ids) {
      const { error } = await supabase.rpc('admin_grant', { p_email: email.trim(), p_course: id })
      if (error) { setBusy(false); return setMsg(error.message.includes('bad email') ? 'Die E-Mail-Adresse sieht nicht richtig aus.' : 'Das hat nicht geklappt: ' + error.message) }
    }
    let note = ''
    if (mail) {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { emailRedirectTo: window.location.origin, shouldCreateUser: true } })
      note = error ? ' Die Login-Mail konnte gerade nicht gesendet werden, sie kann sich aber selbst mit ihrer E-Mail anmelden.' : ' Sie bekommt jetzt ihre Login-Mail.'
    }
    setBusy(false); setMsg('Freigeschaltet für 12 Monate.' + note); setEmail('')
  }
  return (
    <form className="card stack" style={{ gap: 12 }} onSubmit={submit}>
      <h2 style={{ margin: 0 }}>Schülerin freischalten</h2>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>Für Käufe außerhalb des Shops, zum Beispiel bar, per Überweisung oder als Geschenk. Der Zugang gilt 12 Monate. Hat sie schon Zugang, verlängert er sich um 12 Monate.</p>
      <input type="email" required placeholder="E-Mail der Schülerin" value={email} onChange={e => setEmail(e.target.value)} />
      <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
        {[['aquafacial', 'Aquafacial'], ['microneedling', 'Microneedling']].map(([id, n]) => (
          <label key={id} className="row" style={{ gap: 6, fontWeight: 700 }}><input type="checkbox" checked={course[id]} onChange={e => setCourse({ ...course, [id]: e.target.checked })} />{n}</label>
        ))}
      </div>
      <label className="row" style={{ gap: 6, fontSize: 14 }}><input type="checkbox" checked={mail} onChange={e => setMail(e.target.checked)} />Login-Mail direkt an sie schicken</label>
      <button className="pill press" disabled={busy}>{busy ? 'Einen Moment …' : 'Freischalten'}</button>
      {msg && <div style={{ fontSize: 14, fontWeight: 700 }}>{msg}</div>}
    </form>
  )
}

function Students() {
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')
  const [f, setF] = useState('alle')
  useEffect(() => { supabase.rpc('admin_students').then(({ data }) => setRows(data || [])) }, [])
  const total = id => allChapters(COURSES.find(c => c.id === id) || COURSES[0]).length
  const d = x => x ? new Date(x).toLocaleDateString('de-DE') : '–'
  const days = x => Math.ceil((new Date(x) - Date.now()) / 864e5)
  const list = (rows || []).filter(r => {
    const t = (r.email + ' ' + (r.full_name || '')).toLowerCase()
    if (q && !t.includes(q.toLowerCase())) return false
    if (f === 'aktiv') return r.status === 'aktiv' && days(r.expires_at) > 0
    if (f === 'nicht angemeldet') return r.status !== 'aktiv'
    if (f === 'läuft bald ab') return days(r.expires_at) > 0 && days(r.expires_at) <= 30
    if (f === 'abgelaufen') return days(r.expires_at) <= 0
    return true
  }).sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at))
  const people = new Set((rows || []).map(r => r.email.toLowerCase())).size
  const active = new Set((rows || []).filter(r => r.status === 'aktiv').map(r => r.email.toLowerCase())).size
  return (
    <div className="stack" style={{ gap: 12 }}>
      <h1>Schülerinnen</h1>
      {rows === null ? <div className="muted">Lädt …</div> : <>
        <p className="muted">{people} Schülerinnen, davon {active} schon in der neuen Academy angemeldet.</p>
        <input placeholder="Name oder E-Mail suchen" value={q} onChange={e => setQ(e.target.value)} />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['alle', 'aktiv', 'nicht angemeldet', 'läuft bald ab', 'abgelaufen'].map(k => <button key={k} className={'pill sm press' + (f === k ? '' : ' ghost')} onClick={() => setF(k)}>{k}</button>)}
        </div>
        {!list.length && <p className="muted">Keine Einträge.</p>}
        {list.map((r, i) => {
          const pct = Math.min(100, Math.round(100 * r.done / total(r.course_id))), left = days(r.expires_at)
          return (
            <div key={i} className="card stack" style={{ gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <b style={{ wordBreak: 'break-all' }}>{r.full_name || r.email}</b>
                <span className="eyebrow">{r.course_id === 'aquafacial' ? 'Aquafacial' : 'Microneedling'}</span>
              </div>
              {r.full_name && <div className="muted" style={{ fontSize: 13, wordBreak: 'break-all' }}>{r.email}</div>}
              {r.status === 'aktiv' ? <>
                <div style={{ height: 6, background: '#e6e3df', borderRadius: 3 }}><div style={{ width: pct + '%', height: 6, background: '#161616', borderRadius: 3 }} /></div>
                <div style={{ fontSize: 13 }}>{pct} % ({r.done} von {total(r.course_id)} Kapiteln) · zuletzt aktiv {d(r.last_activity || r.last_login)}</div>
              </> : <div style={{ fontSize: 13 }} className="muted">Hat sich in der neuen Academy noch nicht angemeldet.</div>}
              <div style={{ fontSize: 13, color: left <= 0 ? '#b3261e' : left <= 30 ? '#8a5a00' : undefined }}>Zugang bis {d(r.expires_at)}{left <= 0 ? ' (abgelaufen)' : left <= 30 ? ` (noch ${left} Tage)` : ''}</div>
            </div>
          )
        })}
      </>}
    </div>
  )
}

function Admin({ go }) {
  const [qs, setQs] = useState(null)
  const [ans, setAns] = useState({})
  const load = async () => { const { data } = await supabase.from('questions').select('*').order('created_at', { ascending: false }); setQs(data || []) }
  useEffect(() => { load() }, [])
  const answer = async (id) => { const a = (ans[id] || '').trim(); if (!a) return; await supabase.from('questions').update({ answer: a, answered_at: new Date().toISOString() }).eq('id', id); load() }
  return (
    <div className="stack rise" style={{ gap: 16 }}>
      <button className="pill ghost sm press" style={{ alignSelf: 'flex-start' }} onClick={() => go('/')}>‹ Kurse</button>
      <Students />
      <GrantForm />
      <h1>Fragen</h1>
      {qs === null && <div className="muted">Lädt …</div>}
      {qs && !qs.length && <p>Noch keine Fragen.</p>}
      {qs && qs.map(q => (
        <div key={q.id} className="card stack" style={{ gap: 8 }}>
          <div className="eyebrow">{q.course_id} · {q.chapter_key} · {new Date(q.created_at).toLocaleDateString('de-DE')}</div>
          <div style={{ fontWeight: 700 }}>{q.body}</div>
          {q.answer ? <div className="muted">Deine Antwort: {q.answer}</div> : (
            <><textarea rows={3} value={ans[q.id] || ''} onChange={e => setAns({ ...ans, [q.id]: e.target.value })} placeholder="Deine Antwort" /><button className="pill sm press" onClick={() => answer(q.id)}>Antworten</button></>
          )}
        </div>
      ))}
    </div>
  )
}

function PrintPlan({ c, go }) {
  const blocks = (CONTENT[c.name + '|Hygiene-Check & Hygieneplan'] || { blocks: [] }).blocks
  const start = blocks.findIndex(b => b.k === 'h3')
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="row noprint"><button className="pill ghost sm press" onClick={() => go(`/kurs/${c.id}`)}>‹ {c.name}</button><button className="pill sm press" onClick={() => window.print()}>Drucken oder als PDF speichern</button></div>
      <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 2 }}>LAMIDI BEAUTY ACADEMY</div>
      <h1>Hygieneplan {c.name}</h1>
      {blocks.slice(start).map((b, i) => b.k === 'h3' ? <h3 key={i}>{b.t}</h3> : b.k === 'plan' ? (
        <table key={i} className="plan"><tbody><tr><td>{b.t}</td><td><div style={{ fontWeight: 700 }}>{b.w}</div><div className="muted">{b.m}</div></td></tr></tbody></table>
      ) : b.k === 'note' ? <p key={i} className="muted" style={{ fontSize: 13 }}>{b.t}</p> : null)}
    </div>
  )
}

function fmtDate(t) { return new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) }
