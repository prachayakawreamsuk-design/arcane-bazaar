import type { Store } from './run'
type Settings = Store['settings']
let settings: Settings
let ctx: AudioContext | undefined,
  lastSound = 0,
  theme = 'menu',
  beat = 0
export function config(s: Settings, m: string) {
  settings = s
  theme = m
}
function note(
  freq: number,
  duration: number,
  gain: number,
  delay = 0,
  type: OscillatorType = 'sine',
) {
  if (!ctx || !gain) return
  const t = ctx.currentTime + delay,
    osc = ctx.createOscillator(),
    amp = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  amp.gain.setValueAtTime(0.00001, t)
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.025)
  amp.gain.exponentialRampToValueAtTime(0.00001, t + duration)
  osc.connect(amp).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + duration)
}
function score() {
  const battle = theme === 'battle',
    base = theme === 'shop' ? 146.83 : battle ? 110 : 130.81
  const n = [0, 7, 12, 15, 19, 15, 12, 7, -2, 5, 10, 14, 17, 14, 10, 5][
    beat % 16
  ]
  const volume = settings.music * 0.00075
  note(base * 2 ** (n / 12), 1.6, volume, 0, 'triangle')
  if (beat % 4 === 0) {
    note((base * (beat % 16 < 8 ? 1 : 0.891)) / 2, 3, volume * 1.4)
    note(base * 3, 2.5, volume * 0.3, 0.15)
  }
  if (battle) note(55, 0.24, volume * 3, 0, 'triangle')
  beat++
  setTimeout(score, battle ? 260 : 510)
}
export function tone(kind: string) {
  if (!ctx && window.AudioContext) {
    ctx = new AudioContext()
    score()
  }
  if (!ctx) return
  const v = settings.sound * 0.0014
  if (['victory', 'upgrade', 'defeat', 'coin'].includes(kind)) {
    const arpeggio =
      kind === 'defeat'
        ? [392, 330, 261, 196]
        : kind === 'coin'
          ? [900, 1250]
          : [392, 494, 587, 784]
    arpeggio.forEach((f, i) => note(f, 0.8, v, i * 0.09))
    return
  }
  if (ctx.currentTime - lastSound < 0.06) return
  lastSound = ctx.currentTime
  const freq: Record<string, number> = {
    hit: 88,
    fire: 73,
    shield: 240,
    ice: 960,
    time: 520,
    magic: 440,
    heal: 640,
    poison: 155,
  }
  const f = freq[kind] || 660
  note(f, 0.26, v, 0, 'triangle')
  note(f * 1.5, 0.43, v * 0.6, 0.045)
}
const colors: Record<string, number> = {
  fire: 0xff6823,
  shield: 0x559dff,
  ice: 0xa4eeff,
  time: 0x26ffcb,
  magic: 0xcb73ff,
  heal: 0xffef86,
  poison: 0x8fff54,
  hit: 0xffcd65,
}
export let burst = (_x: number, _y: number, _kind: string) => {}
let ambient = true
let toggleAmbient: ((on: boolean) => void) | undefined
export function setAmbient(on: boolean) {
  ambient = on
  toggleAmbient?.(on)
}
export async function startEffects() {
  document.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button, [draggable=true]')) {
      tone('tap')
      const target = (e.target as Element).closest('button, [draggable=true]')!
      const spell = target.matches('.hero,.event,.tile')
        ? 'magic'
        : target.matches('.round,.minor')
          ? 'time'
          : 'fire'
      if (
        !settings.flash ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return
      burst(e.clientX, e.clientY, spell)
      // A lightweight response also works if WebGL failed to initialize.
      const pulse = document.createElement('span')
      pulse.className = 'tap-sigil ' + spell
      pulse.style.left = e.clientX + 'px'
      pulse.style.top = e.clientY + 'px'
      document.body.append(pulse)
      setTimeout(() => pulse.remove(), 540)
    }
  })
  try {
    const { Application, Graphics, GlProgram, Filter, RendererType } =
      await import('pixi.js')
    const app = new Application()
    await app.init({
      resizeTo: window,
      backgroundAlpha: 0,
      preference: 'webgl',
      autoDensity: true,
      resolution: 1,
    })
    app.canvas.id = 'effects'
    document.body.append(app.canvas)
    const glow = new Graphics(),
      dust = new Graphics()
    app.stage.addChild(glow, dust)
    const glProgram = GlProgram.from({
      vertex: `
 in vec2 aPosition;
 out vec2 vTextureCoord;
 uniform vec4 uInputSize;
 uniform vec4 uOutputFrame;
 uniform vec4 uOutputTexture;
 void main(){
 vec2 p=aPosition*uOutputFrame.zw+uOutputFrame.xy;
 p.x=p.x*(2.0/uOutputTexture.x)-1.0;
 p.y=p.y*(2.0*uOutputTexture.z/uOutputTexture.y)-uOutputTexture.z;
 gl_Position=vec4(p,0.,1.);
 vTextureCoord=aPosition*(uOutputFrame.zw*uInputSize.zw);
 }`,
      fragment: `
 in vec2 vTextureCoord;
 uniform sampler2D uTexture;
 uniform float uTime;
 out vec4 finalColor;
 void main(){
 vec4 c=texture(uTexture,vTextureCoord);
 float x=vTextureCoord.x+0.28*vTextureCoord.y;
 float wave=0.5+0.5*sin(x*26.-uTime*1.9+0.15*sin(36.*vTextureCoord.y+uTime));
 float shine=pow(wave,24.)*0.19;
 finalColor=c*shine;
 }`,
    })
    const foil = new Filter({
      glProgram,
      resources: { shine: { uTime: { value: 0, type: 'f32' } } },
    })
    glow.filters = [foil]
    type Particle = {
      x: number
      y: number
      v: number
      w: number
      t: number
      life: number
      color: number
    }
    let sparks: Particle[] = []
    let waves: {
      x: number
      y: number
      kind: string
      color: number
      t: number
    }[] = []
    const motes = Array.from({ length: 200 }, () => ({
      x: Math.random(),
      y: Math.random(),
      rate: Math.random(),
      z: Math.random(),
    }))
    burst = (x, y, k) => {
      if (!settings.flash || !ambient) return
      const color = colors[k] || colors.hit
      waves.push({ x, y, kind: k, color, t: 0 })
      waves = waves.slice(-12)
      for (let i = 0; i < 10 + settings.quality * 7; i++) {
        const a = Math.random() * 6.28,
          s = 35 + Math.random() * 175
        sparks.push({
          x,
          y,
          v: Math.cos(a) * s,
          w: Math.sin(a) * s - 70,
          t: 0,
          life: 0.25 + Math.random() * 0.55,
          color,
        })
      }
      sparks = sparks.slice(-480)
    }
    let update = 0
    toggleAmbient = (on) => {
      app.canvas.style.visibility = on ? 'visible' : 'hidden'
      if (on) app.start()
      else {
        app.stop()
        sparks.length = waves.length = 0
      }
    }
    toggleAmbient(ambient)
    app.ticker.maxFPS = 60
    app.ticker.add((t) => {
      const dt = t.deltaMS / 1000,
        now = performance.now() / 1000
      foil.resources.shine.uniforms.uTime = now
      if (now > update) {
        app.ticker.maxFPS = [20, 30, 45, 60, 60][settings.quality]
        update = now + 0.15
        glow.clear()
        if (
          app.renderer.type === RendererType.WEBGL &&
          settings.flash &&
          settings.quality > 0
        )
          document.querySelectorAll('.foil').forEach((el) => {
            const r = el.getBoundingClientRect()
            glow
              .roundRect(r.left + 4, r.top + 4, r.width - 8, r.height - 8, 9)
              .fill(Number((el as HTMLElement).dataset.tint) || 0xffdd95)
          })
      }
      dust.clear()
      if (settings.flash)
        for (const m of motes.slice(0, 40 + settings.quality * 35)) {
          const x = m.x * innerWidth + Math.sin(now * m.rate * 1.4) * 25,
            y =
              ((m.y + 10 - ((now * (0.016 + m.rate * 0.045)) % 1)) % 1) *
              innerHeight
          const a = 0.55 + 0.42 * Math.sin(m.z * 45 + now * 2.5)
          dust.circle(x, y, 4 * m.z).fill({ color: 0xff7700, alpha: 0.12 * a })
          dust.circle(x, y, 0.6 + m.z * 1.3).fill({ color: 0xffdf84, alpha: a })
        }
      waves = waves.filter((w) => (w.t += dt) < 0.55 && settings.flash)
      for (const wave of waves) {
        const { x, y, color, kind } = wave,
          f = wave.t / 0.55,
          r = (1 - (1 - f) ** 3) * Math.min(innerWidth * 0.06, 90),
          alpha = 1 - f
        if (kind === 'ice' || kind === 'time') {
          for (let j = 0; j < 12; j++) {
            const angle = (j * Math.PI) / 6 + (kind === 'time' ? f * 1.3 : 0)
            const vx = Math.cos(angle) * r,
              vy = Math.sin(angle) * r
            dust
              .moveTo(x + vx * 0.75, y + vy * 0.75)
              .lineTo(x + vx, y + vy)
              .stroke({ width: 2, alpha, color })
          }
        }
        if (kind === 'magic' || kind === 'time' || kind === 'shield') {
          dust.circle(x, y, r).stroke({ width: 2, alpha, color })
          dust
            .circle(x, y, 0.68 * r)
            .stroke({ width: 1.5, alpha, color: 0xfff9cf })
        }
        if (kind === 'fire' || kind === 'heal' || kind === 'poison') {
          for (let i = 1; i <= 3; i++)
            dust
              .circle(x, y - r * 0.27, r * 0.26 * i)
              .fill({ color, alpha: alpha * 0.18 })
        }
      }
      sparks = sparks.filter((p) => (p.t += dt) < p.life)
      for (const p of sparks) {
        const f = p.t / p.life
        p.x += p.v * dt
        p.y += p.w * dt
        p.w += 160 * dt
        dust.circle(p.x, p.y, 6 * (1 - f)).fill({ color: p.color, alpha: 0.3 })
        dust
          .moveTo(p.x, p.y)
          .lineTo(p.x - p.v * 0.035, p.y - p.w * 0.035)
          .stroke({
            color: f < 0.3 ? 0xffefa0 : p.color,
            width: 2,
            alpha: 1 - f,
          })
      }
    })
  } catch (e) {
    console.warn('WebGL effects unavailable', e)
    document.body.classList.add('fallback')
  }
}

// One bounded impact chord per rendered tick, with optional accent layers.
export function impactSound(
  root: number,
  volume: number,
  critical: boolean,
  shatter: boolean,
  ultimate: boolean,
) {
  if (!settings.sound || !volume) return
  if (!ctx && window.AudioContext) {
    ctx = new AudioContext()
    score()
  }
  if (!ctx) return
  const v = (settings.sound * 0.001 * volume) / 100
  note(root, 0.18, v, 0, 'triangle')
  note(Math.min(root / 2, 105), 0.32, v * 0.85)
  note(root * 2.01, 0.24, 0.36 * v, 0.018)
  if (critical) note(1530, 0.19, v * 0.65, 0.01, 'triangle')
  if (shatter)
    for (const [i, f] of [1310, 1840, 2450].entries())
      note(f, 0.26, v * 0.48, i * 0.032)
  if (ultimate)
    for (const [i, n] of [1, 1.5, 2, 3].entries())
      note(root * n, 0.51, v * 0.45, 0.06 * i, 'triangle')
}
export function fxQuality() {
  return settings?.quality ?? 2
}

export function monsterVoice(index: number, short: boolean) {
  if (!ctx || !settings.sound) return
  const t = ctx.currentTime,
    v = settings.sound * (short ? 0.00025 : 0.0011)
  const root = 142 - (index % 10) * 4 - Math.floor(index / 10) * 29
  const length = short ? 0.24 : 1.25
  for (const ratio of [1, 0.49, 1.53]) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(root * ratio, t)
    osc.frequency.exponentialRampToValueAtTime(
      root * ratio * 1.7,
      t + length * 0.26,
    )
    osc.frequency.exponentialRampToValueAtTime(root * ratio * 0.58, t + length)
    filter.frequency.value = 360 + (index % 10) * 45
    gain.gain.setValueAtTime(0.00001, t)
    gain.gain.exponentialRampToValueAtTime(v, t + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + length)
    osc.connect(filter).connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + length)
  }
}

export function castSound(
  root: number,
  volume: number,
  ultimate: boolean,
  duration: number,
) {
  if (!ctx || !settings.sound || !volume || duration < 0.1) return
  const t = ctx.currentTime,
    len = Math.min(duration, 0.36)
  const v = (settings.sound * 0.00034 * volume) / 100
  const sweep = ctx.createOscillator(),
    amp = ctx.createGain()
  sweep.type = 'triangle'
  sweep.frequency.setValueAtTime(root * 0.42, t)
  sweep.frequency.exponentialRampToValueAtTime(root * 1.6, t + len)
  amp.gain.setValueAtTime(0.00001, t)
  amp.gain.exponentialRampToValueAtTime(v, t + len * 0.63)
  amp.gain.exponentialRampToValueAtTime(0.00001, t + len)
  sweep.connect(amp).connect(ctx.destination)
  sweep.start(t)
  sweep.stop(t + len)
  if (ultimate) note(55, 0.31, v * 1.6, 0, 'sine')
}
