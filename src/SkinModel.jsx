import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LAYERS } from './data/courses'

// Block dimensions (scene units)
const W = 4.2, D = 3, H_EPI = 0.34, H_DER = 1.7, H_HYP = 1.15
const Y_HYP = 0, Y_DER = H_HYP, Y_EPI = H_HYP + H_DER, TOP = Y_EPI + H_EPI
const EXPLODE = [0.85, 0.42, 0] // lift per layer when opened (epi, dermis, hypo)

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const relief = (x, z) => 0.035 * Math.sin(x * 3.1 + Math.sin(z * 1.7)) * Math.cos(z * 2.3) + 0.018 * Math.sin(x * 9 + z * 6) + 0.01 * Math.sin(x * 17 - z * 13)

function tube(points, r, seg = 48, radial = 10) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), seg, r, radial, false)
}
function mat(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, transparent: true, ...o })
}

function buildEpidermis() {
  const g = new THREE.BoxGeometry(W, H_EPI, D, 160, 8, 114)
  const pos = g.attributes.position, col = []
  const c = new THREE.Color(), r = rng(7)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const t = (y + H_EPI / 2) / H_EPI // 0 bottom .. 1 top
    if (y > H_EPI / 2 - 1e-4) pos.setY(i, y + relief(x, z))
    else if (t > 0.05) pos.setY(i, y + relief(x, z) * t)
    // strata colours: basal (brown) -> spinous -> granular -> corneum (pale)
    if (t < 0.22) c.set('#9a5d48'); else if (t < 0.55) c.set('#d79a82'); else if (t < 0.85) c.set('#e8b49c'); else c.set('#f3d2c1')
    c.offsetHSL(0, 0, (r() - 0.5) * 0.04)
    col.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  const m = mat('#ffffff', { vertexColors: true, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ffd6c8'), sheenRoughness: 0.5, clearcoat: 0.35 })
  const mesh = new THREE.Mesh(g, m)
  mesh.position.y = Y_EPI + H_EPI / 2
  const grp = new THREE.Group(); grp.add(mesh)
  // pores
  const pr = rng(11), poreG = new THREE.CircleGeometry(0.022, 12), poreM = mat('#8d5444', { roughness: 0.9, clearcoat: 0 })
  const pores = new THREE.InstancedMesh(poreG, poreM, 70), o = new THREE.Object3D()
  for (let i = 0; i < 70; i++) {
    const x = (pr() - 0.5) * (W - 0.2), z = (pr() - 0.5) * (D - 0.2)
    o.position.set(x, TOP + relief(x, z) + 0.003, z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(0.6 + pr()); o.updateMatrix()
    pores.setMatrixAt(i, o.matrix)
  }
  grp.add(pores)
  return grp
}

function shell(h, y, top, bottom, opacity) {
  const g = new THREE.BoxGeometry(W, h, D, 1, 12, 1)
  const pos = g.attributes.position, col = [], a = new THREE.Color(top), b = new THREE.Color(bottom), c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) { c.copy(b).lerp(a, (pos.getY(i) + h / 2) / h); col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  const m = mat('#ffffff', { vertexColors: true, opacity, depthWrite: false, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide, transmission: 0 })
  const mesh = new THREE.Mesh(g, m); mesh.position.y = y + h / 2; mesh.renderOrder = 2
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, h, D)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }))
  edges.position.copy(mesh.position)
  return [mesh, edges]
}

function buildDermis() {
  const grp = new THREE.Group()
  grp.add(...shell(H_DER, Y_DER, '#f4a99a', '#d9786a', 0.5))
  const r = rng(23)
  const red = mat('#c3242f', { emissive: '#5a0a10', emissiveIntensity: 0.25 }), blue = mat('#2f4f9e', { emissive: '#0c1a40', emissiveIntensity: 0.25 })
  const collagen = [], reds = [], blues = []
  // collagen & elastin fibre bundles
  for (let i = 0; i < 26; i++) {
    const y = Y_DER + 0.12 + r() * (H_DER - 0.35), z = (r() - 0.5) * (D - 0.25), pts = []
    for (let k = 0; k <= 8; k++) { const x = -W / 2 + 0.08 + (k / 8) * (W - 0.16); pts.push([x, y + Math.sin(k * 1.3 + i) * 0.09, z + Math.cos(k * 0.9 + i) * 0.2]) }
    collagen.push(tube(pts, 0.008 + r() * 0.008, 60, 6))
  }
  grp.add(new THREE.Mesh(mergeGeometries(collagen), mat('#f7c9bd', { roughness: 0.6, opacity: 0.55 })))
  // papillary capillary loops + ascending/descending vessels
  for (let i = 0; i < 9; i++) {
    const x = -W / 2 + 0.35 + i * ((W - 0.7) / 8), z = (r() - 0.5) * (D - 0.6), top = Y_EPI - 0.06
    reds.push(tube([[x - 0.06, Y_DER + 0.15, z], [x - 0.08, Y_DER + H_DER * 0.5, z + 0.05], [x - 0.05, top - 0.12, z], [x, top, z]], 0.022, 40, 8))
    blues.push(tube([[x, top, z], [x + 0.05, top - 0.12, z], [x + 0.08, Y_DER + H_DER * 0.5, z - 0.05], [x + 0.06, Y_DER + 0.15, z]], 0.024, 40, 8))
  }
  // dermal plexus
  reds.push(tube([[-W / 2, Y_DER + 0.16, -0.5], [-1, Y_DER + 0.2, -0.3], [0.2, Y_DER + 0.12, -0.6], [1.2, Y_DER + 0.18, -0.2], [W / 2, Y_DER + 0.15, -0.4]], 0.035, 80, 10))
  blues.push(tube([[-W / 2, Y_DER + 0.2, 0.6], [-0.8, Y_DER + 0.14, 0.4], [0.4, Y_DER + 0.22, 0.7], [1.3, Y_DER + 0.14, 0.45], [W / 2, Y_DER + 0.2, 0.55]], 0.04, 80, 10))
  grp.add(new THREE.Mesh(mergeGeometries(reds), red), new THREE.Mesh(mergeGeometries(blues), blue))
  // hair follicles with shaft, bulb, sebaceous gland, arrector pili
  const sheath = [], shafts = [], glands = [], bulbs = [], muscles = []
  ;[[-1.2, -0.4, 0.2], [0.15, 0.55, -0.15], [1.35, -0.2, 0.25]].forEach(([x, z, tilt]) => {
    const by = Y_DER + 0.12
    const top = [x + tilt * 1.6, TOP + 0.02, z]
    sheath.push(tube([[x, by + 0.12, z], [x + tilt * 0.6, Y_DER + H_DER * 0.55, z], top], 0.075, 40, 14))
    shafts.push(tube([[x, by + 0.05, z], [x + tilt * 0.6, Y_DER + H_DER * 0.55, z], top, [top[0] + tilt * 1.3 + 0.12, TOP + 0.75, z + 0.05], [top[0] + tilt * 2.4 + 0.45, TOP + 1.25, z + 0.12]], 0.028, 60, 8))
    const bulb = new THREE.SphereGeometry(0.13, 24, 18); bulb.scale(1, 1.3, 1); bulb.translate(x, by + 0.04, z); bulbs.push(bulb)
    for (let k = 0; k < 4; k++) { const s = new THREE.SphereGeometry(0.075 + k * 0.01, 16, 12); s.translate(x + tilt * 0.9 + 0.14 + (k % 2) * 0.07, Y_DER + H_DER * 0.68 + k * 0.06, z + (k - 1.5) * 0.05); glands.push(s) }
    muscles.push(tube([[x + tilt * 0.4 - 0.05, Y_DER + H_DER * 0.42, z], [x - 0.3, Y_DER + H_DER * 0.7, z], [x - 0.45, Y_EPI - 0.04, z]], 0.026, 30, 8))
  })
  grp.add(new THREE.Mesh(mergeGeometries(sheath), mat('#e9c1a6', { opacity: 0.75, roughness: 0.5 })))
  grp.add(new THREE.Mesh(mergeGeometries(shafts), mat('#2a1c16', { roughness: 0.35, clearcoat: 1 })))
  grp.add(new THREE.Mesh(mergeGeometries(bulbs), mat('#6b3a2a', { roughness: 0.4 })))
  grp.add(new THREE.Mesh(mergeGeometries(glands), mat('#f3d27a', { roughness: 0.3, clearcoat: 1, emissive: '#5a4300', emissiveIntensity: 0.2 })))
  grp.add(new THREE.Mesh(mergeGeometries(muscles), mat('#b4473f', { roughness: 0.6 })))
  // nerve endings
  grp.add(new THREE.Mesh(tube([[-W / 2, Y_DER + 0.4, 0.1], [-0.4, Y_DER + 0.55, 0.0], [0.6, Y_DER + 1.0, 0.2], [0.75, Y_EPI - 0.08, 0.25]], 0.018, 50, 8), mat('#f2c33c', { emissive: '#6b4e00', emissiveIntensity: 0.4 })))
  return grp
}

function buildHypodermis() {
  const grp = new THREE.Group()
  grp.add(...shell(H_HYP, Y_HYP, '#f6d98a', '#e0b453', 0.38))
  const r = rng(41), o = new THREE.Object3D()
  const N = 150, fat = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), mat('#f6d977', { roughness: 0.18, clearcoat: 1, emissive: '#4d3a00', emissiveIntensity: 0.15 }), N)
  let n = 0
  for (let tries = 0; n < N && tries < 4000; tries++) {
    const s = 0.12 + r() * 0.08, x = (r() - 0.5) * (W - 2 * s), y = Y_HYP + s + r() * (H_HYP - 2 * s - 0.05), z = (r() - 0.5) * (D - 2 * s)
    if (Math.abs(z) < 0.18 && y < Y_HYP + 0.6) continue // keep vessel channel free
    o.position.set(x, y, z); o.scale.set(s, s * (0.85 + r() * 0.3), s); o.rotation.set(r() * 3, r() * 3, 0); o.updateMatrix()
    fat.setMatrixAt(n++, o.matrix)
  }
  fat.count = n
  grp.add(fat)
  const wavy = (z, y, a) => [...Array(7)].map((_, k) => [-W / 2 + (k / 6) * W, y + Math.sin(k * 1.4 + a) * 0.05, z + Math.cos(k * 1.1 + a) * 0.06])
  grp.add(new THREE.Mesh(tube(wavy(-0.06, Y_HYP + 0.32, 0), 0.1, 80, 16), mat('#c0202c', { emissive: '#4a0508', emissiveIntensity: 0.3 })))
  grp.add(new THREE.Mesh(tube(wavy(0.16, Y_HYP + 0.36, 2), 0.115, 80, 16), mat('#2c4a99', { emissive: '#0a1438', emissiveIntensity: 0.3 })))
  // sweat gland coil + duct
  const coil = []
  for (let k = 0; k <= 120; k++) { const t = k / 120 * Math.PI * 7; coil.push([-0.45 + Math.cos(t) * 0.14, Y_HYP + H_HYP - 0.22 + (k / 120) * 0.16, -0.9 + Math.sin(t) * 0.14]) }
  coil.push([-0.42, Y_DER + 0.3, -0.85], [-0.36, Y_DER + 1.0, -0.8], [-0.32, TOP + 0.01, -0.78])
  grp.add(new THREE.Mesh(tube(coil, 0.028, 260, 8), mat('#bfe6ff', { roughness: 0.2, clearcoat: 1, emissive: '#1d4a66', emissiveIntensity: 0.25 })))
  // Pacinian corpuscle
  const pc = new THREE.Group()
  for (let k = 0; k < 4; k++) pc.add(new THREE.Mesh(new THREE.SphereGeometry(0.16 - k * 0.035, 24, 16), mat('#f7f0e0', { opacity: 0.35 + k * 0.15, roughness: 0.2, depthWrite: k === 3 })))
  pc.scale.set(1.6, 1, 1); pc.position.set(1.25, Y_HYP + 0.75, 0.95)
  grp.add(pc)
  grp.add(new THREE.Mesh(tube([[W / 2, Y_HYP + 0.7, 0.9], [1.5, Y_HYP + 0.74, 0.95]], 0.02, 12, 8), mat('#f2c33c')))
  return grp
}

export default function SkinModel() {
  const host = useRef(null)
  const api = useRef(null)
  const [open, setOpen] = useState(false)
  const [layer, setLayer] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current
    let renderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch { setFailed(true); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
    camera.position.set(5.5, 4.3, 6.5)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 1.7, 0)
    controls.enableZoom = false; controls.enablePan = false
    controls.enableDamping = true; controls.dampingFactor = 0.08
    controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.45
    controls.autoRotate = true; controls.autoRotateSpeed = 0.9
    controls.addEventListener('start', () => { controls.autoRotate = false })

    scene.add(new THREE.HemisphereLight('#fff6f0', '#3a2a24', 0.9))
    const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(4, 8, 5); scene.add(key)
    const rim = new THREE.DirectionalLight('#ffd9c9', 1.4); rim.position.set(-6, 3, -5); scene.add(rim)

    // soft floor shadow
    const sc = document.createElement('canvas'); sc.width = sc.height = 128
    const sx = sc.getContext('2d'), gr = sx.createRadialGradient(64, 64, 4, 64, 64, 64)
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128)
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }))
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.02; scene.add(shadow)

    const groups = [buildEpidermis(), buildDermis(), buildHypodermis()]
    const root = new THREE.Group(); root.position.y = 0; groups.forEach(g => root.add(g)); scene.add(root)
    groups.forEach(g => g.traverse(o => { if (o.material) { o.material.userData.base = o.material.opacity; o.material.transparent = true } }))
    const state = { open: false, layer: 0, lift: [0, 0, 0] }

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2()
    let down = null
    const onDown = (e) => { down = [e.clientX, e.clientY] }
    const onUp = (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return
      const b = renderer.domElement.getBoundingClientRect()
      ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(ptr, camera)
      const hit = ray.intersectObjects(root.children, true)[0]
      if (hit) { let o = hit.object; while (o.parent !== root) o = o.parent; const i = groups.indexOf(o); if (i >= 0) api.current.pick(i) }
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)

    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < 420 ? 40 : 34; camera.updateProjectionMatrix() }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(el)
    let visible = true
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting }); io.observe(el)

    let raf
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      groups.forEach((g, i) => {
        const target = state.open ? EXPLODE[i] : 0
        state.lift[i] += (target - state.lift[i]) * 0.09
        g.position.y = state.lift[i]
        const dim = state.open && state.layer !== i
        g.traverse(o => { if (o.material) { const t = dim ? o.material.userData.base * 0.16 : o.material.userData.base; o.material.opacity += (t - o.material.opacity) * 0.12 } })
      })
      controls.target.y += ((state.open ? 2.05 : 1.7) - controls.target.y) * 0.08
      const z = state.open ? 0.8 : 1
      if (Math.abs(camera.zoom - z) > 0.001) { camera.zoom += (z - camera.zoom) * 0.08; camera.updateProjectionMatrix() }
      controls.update()
      renderer.render(scene, camera)
    }
    loop()
    api.current = {
      set: (o, l) => { state.open = o; state.layer = l },
      pick: (i) => { setLayer(i); setOpen(true) },
    }
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose()
      scene.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose() } })
      pmrem.dispose(); renderer.dispose(); renderer.domElement.remove()
    }
  }, [])

  useEffect(() => { api.current?.set(open, layer) }, [open, layer])

  if (failed) return null
  const L = LAYERS[layer]
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 style={{ margin: 0 }}>Haut in 3D</h2><span className="muted" style={{ fontSize: 12 }}>Drehen, aufklappen, antippen</span>
      </div>
      <div className="skin3d">
        <div ref={host} className="skin3d-canvas" />
        <div className="eyebrow skin3d-tag">{open ? L.short : 'Hautquerschnitt'}</div>
        <div className="skin3d-legend">
          <span><i style={{ background: '#c3242f' }} />Arterie</span>
          <span><i style={{ background: '#2f4f9e' }} />Vene</span>
          <span><i style={{ background: '#f2c33c' }} />Nerv</span>
          <span><i style={{ background: '#bfe6ff' }} />Schweißdrüse</span>
        </div>
        <button className="pill sm press skin3d-btn" onClick={() => setOpen(!open)}>{open ? 'Zuklappen' : 'Schichten aufklappen'}</button>
      </div>
      <div className="row" style={{ gap: 6 }}>
        {LAYERS.map((l, i) => <button key={i} className="press" onClick={() => { setLayer(i); setOpen(true) }} style={{ flex: 1, height: 38, borderRadius: 999, border: '1px solid #161616', background: open && i === layer ? '#161616' : '#fff', color: open && i === layer ? '#fff' : '#161616', fontSize: 12, fontWeight: 800 }}>{l.short}</button>)}
      </div>
      <div style={{ borderLeft: '3px solid #161616', padding: '2px 0 2px 14px' }}>
        <div style={{ fontSize: 17, fontWeight: 900 }}>{L.name}</div>
        <p>{L.text}</p>
      </div>
    </div>
  )
}
