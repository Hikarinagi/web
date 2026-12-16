import { clamp, expDecay } from '../math/filters.js'
import type { Live2DModel } from '../model/live2dModel.js'
import type {
  AudioLipSyncSample,
  SpeakSession,
  SpeakTextOptions,
  VowelId,
} from '../schema/types.js'

interface VowelShape {
  readonly openY: number
  readonly form: number
  readonly funnel: number
}

const VOWEL_SHAPES: Readonly<Record<VowelId, VowelShape>> = {
  REST: { openY: 0, form: 0, funnel: 0 },
  A: { openY: 0.92, form: 0.2, funnel: 0.05 },
  I: { openY: 0.34, form: 0.55, funnel: 0 },
  U: { openY: 0.4, form: -0.35, funnel: 0.9 },
  E: { openY: 0.62, form: 0.38, funnel: 0 },
  O: { openY: 0.78, form: -0.25, funnel: 0.65 },
}

const CJK_VOWEL_CYCLE: readonly VowelId[] = ['A', 'E', 'O', 'I', 'U', 'A', 'O', 'E']

const REST_SAMPLE: AudioLipSyncSample = {
  level: 0,
  vowel: 'REST',
  openY: 0,
  form: 0,
  funnel: 0,
}

export interface LipSyncSegment {
  readonly charIndex: number
  readonly start: number
  readonly end: number
  readonly vowel: VowelId
  readonly peak: number
}

function classifyCodePoint(cp: number): { vowel: VowelId; duration: number; peak: number } {
  if (cp === 0x20 || cp === 0x09 || cp === 0x3000)
    return { vowel: 'REST', duration: 0.055, peak: 0 }
  if (
    cp === 0x0a ||
    cp === 0x2e ||
    cp === 0x21 ||
    cp === 0x3f ||
    cp === 0x3002 ||
    cp === 0xff01 ||
    cp === 0xff1f
  ) {
    return { vowel: 'REST', duration: 0.26, peak: 0 }
  }
  if (
    cp === 0x2c ||
    cp === 0x3b ||
    cp === 0x3a ||
    cp === 0x2d ||
    cp === 0x2026 ||
    cp === 0x3001 ||
    cp === 0xff0c ||
    cp === 0xff1b ||
    cp === 0xff1a ||
    cp === 0x2014
  ) {
    return { vowel: 'REST', duration: 0.15, peak: 0 }
  }
  if (
    cp === 0x22 ||
    cp === 0x27 ||
    cp === 0x28 ||
    cp === 0x29 ||
    cp === 0x300c ||
    cp === 0x300d ||
    cp === 0x300e ||
    cp === 0x300f ||
    cp === 0x3010 ||
    cp === 0x3011 ||
    cp === 0xff08 ||
    cp === 0xff09 ||
    cp === 0x201c ||
    cp === 0x201d
  ) {
    return { vowel: 'REST', duration: 0.03, peak: 0 }
  }
  if ((cp >= 0x3041 && cp <= 0x3096) || (cp >= 0x30a1 && cp <= 0x30f6)) {
    const base = cp >= 0x30a1 ? cp - 0x30a1 : cp - 0x3041
    const vowels: readonly VowelId[] = ['A', 'I', 'U', 'E', 'O']
    return { vowel: vowels[base % 5] ?? 'A', duration: 0.11, peak: 0.85 }
  }
  if (
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0xac00 && cp <= 0xd7af)
  ) {
    const hash = (cp * 2654435761) >>> 0
    const vowel = CJK_VOWEL_CYCLE[hash % CJK_VOWEL_CYCLE.length] ?? 'A'
    const peak = 0.72 + ((hash >>> 4) % 28) * 0.01
    return { vowel, duration: 0.125, peak }
  }
  const lower = cp >= 0x41 && cp <= 0x5a ? cp + 32 : cp
  if (lower === 0x61) return { vowel: 'A', duration: 0.095, peak: 0.92 }
  if (lower === 0x65) return { vowel: 'E', duration: 0.09, peak: 0.76 }
  if (lower === 0x69 || lower === 0x79) return { vowel: 'I', duration: 0.085, peak: 0.65 }
  if (lower === 0x6f) return { vowel: 'O', duration: 0.095, peak: 0.88 }
  if (lower === 0x75 || lower === 0x77) return { vowel: 'U', duration: 0.09, peak: 0.7 }
  if (lower >= 0x61 && lower <= 0x7a) return { vowel: 'REST', duration: 0.042, peak: 0.18 }
  if (cp >= 0x30 && cp <= 0x39) {
    const vowels: readonly VowelId[] = ['O', 'I', 'U', 'A', 'E']
    return { vowel: vowels[(cp - 0x30) % 5] ?? 'O', duration: 0.105, peak: 0.78 }
  }
  return { vowel: 'REST', duration: 0.04, peak: 0 }
}

export function buildLipSyncTimeline(
  text: string,
  speed = 1,
): {
  segments: LipSyncSegment[]
  duration: number
} {
  const safeSpeed = clamp(speed, 0.35, 3.0)
  const segments: LipSyncSegment[] = []
  let cursor = 0
  let charIndex = 0
  for (const ch of text) {
    const info = classifyCodePoint(ch.codePointAt(0) ?? 0)
    const segDur = info.duration / safeSpeed
    segments.push({
      charIndex,
      start: cursor,
      end: cursor + segDur,
      vowel: info.vowel,
      peak: info.peak,
    })
    cursor += segDur
    charIndex++
  }
  return { segments, duration: cursor }
}

function bandEnergy(
  bins: ArrayLike<number>,
  binHz: number,
  loHz: number,
  hiHz: number,
  mode: 'linear' | 'byte' | 'db',
): number {
  const start = Math.max(1, Math.floor(loHz / binHz))
  const end = Math.min(bins.length - 1, Math.ceil(hiHz / binHz))
  if (start > end) return 0
  let sum = 0
  let count = 0
  for (let i = start; i <= end; i++) {
    const raw = bins[i] ?? 0
    let mag: number
    if (mode === 'byte') {
      mag = raw / 255
    } else if (mode === 'db') {
      mag = Number.isFinite(raw) ? clamp((raw + 90) / 70, 0, 1) : 0
    } else {
      mag = raw > 0 ? raw : 0
    }
    sum += mag * mag
    count++
  }
  return count > 0 ? sum / count : 0
}

function classifyFormantBands(
  eLow: number,
  eOpen: number,
  eBack: number,
  eFront: number,
  level: number,
): AudioLipSyncSample {
  if (level <= 0.015) return REST_SAMPLE
  const total = eLow + eOpen + eBack + eFront
  if (total <= 1e-8) {
    const shape = VOWEL_SHAPES.A
    return {
      level,
      vowel: 'A',
      openY: shape.openY * level,
      form: shape.form * level,
      funnel: shape.funnel * level,
    }
  }

  const rLow = eLow / total
  const rOpen = eOpen / total
  const rBack = eBack / total
  const rFront = eFront / total

  const scoreA = rOpen * 1.15 + rBack * 0.75 - rFront * 0.45 - rLow * 0.35
  const scoreI = rFront * 1.35 + rLow * 0.45 - rOpen * 0.65 - rBack * 0.45
  const scoreU = rLow * 1.35 + rBack * 0.35 - rOpen * 0.5 - rFront * 0.7
  const scoreE = Math.min(rOpen + rLow * 0.35, rFront) * 2.1 + rFront * 0.45 + rOpen * 0.35
  const scoreO =
    Math.min(rLow + rOpen * 0.45, rBack) * 2.0 + rBack * 0.45 + rLow * 0.35 - rFront * 0.6

  let vowel: VowelId = 'A'
  let best = scoreA
  if (scoreI > best) {
    best = scoreI
    vowel = 'I'
  }
  if (scoreU > best) {
    best = scoreU
    vowel = 'U'
  }
  if (scoreE > best) {
    best = scoreE
    vowel = 'E'
  }
  if (scoreO > best) {
    vowel = 'O'
  }

  const shape = VOWEL_SHAPES[vowel]
  return {
    level,
    vowel,
    openY: clamp(shape.openY * level, 0, 1),
    form: clamp(shape.form * level, -1, 1),
    funnel: clamp(shape.funnel * level, 0, 1),
  }
}

export function analyzeAudioSpectrum(
  spectrum: Uint8Array | Float32Array,
  sampleRate: number,
  fftSize: number,
  format: 'byte' | 'db' | 'linear' = spectrum instanceof Uint8Array ? 'byte' : 'linear',
  levelOverride?: number,
): AudioLipSyncSample {
  if (spectrum.length === 0 || sampleRate <= 0 || fftSize <= 0) return REST_SAMPLE
  const binHz = sampleRate / fftSize
  const eLow = bandEnergy(spectrum, binHz, 220, 500, format)
  const eOpen = bandEnergy(spectrum, binHz, 520, 1020, format)
  const eBack = bandEnergy(spectrum, binHz, 780, 1450, format)
  const eFront = bandEnergy(spectrum, binHz, 1650, 3400, format)

  let level = levelOverride
  if (level === undefined) {
    const voiceRms = Math.sqrt((eLow + eOpen + eBack + eFront) * 0.25)
    level = clamp((voiceRms - 0.04) * 2.6, 0, 1)
  } else {
    level = clamp(level, 0, 1)
  }

  return classifyFormantBands(eLow, eOpen, eBack, eFront, level)
}

function radix2FftMag(pcm: Float32Array): { mag: Float32Array; fftSize: number } {
  let n = 64
  const maxN = Math.min(1024, pcm.length)
  while (n * 2 <= maxN) n *= 2
  const real = new Float32Array(n)
  const imag = new Float32Array(n)
  const start = Math.max(0, pcm.length - n)
  const invNMinus1 = n > 1 ? 1 / (n - 1) : 0
  for (let i = 0; i < n; i++) {
    const win = 0.5 * (1 - Math.cos(2 * Math.PI * i * invNMinus1))
    real[i] = (pcm[start + i] ?? 0) * win
  }

  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    while ((j & bit) !== 0) {
      j ^= bit
      bit >>= 1
    }
    j ^= bit
    if (i < j) {
      const tr = real[i]!
      real[i] = real[j]!
      real[j] = tr
    }
  }

  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1
    const step = (-2 * Math.PI) / size
    const wStepR = Math.cos(step)
    const wStepI = Math.sin(step)
    for (let i = 0; i < n; i += size) {
      let wr = 1
      let wi = 0
      for (let j = 0; j < half; j++) {
        const u = i + j
        const v = u + half
        const tr = wr * real[v]! - wi * imag[v]!
        const ti = wr * imag[v]! + wi * real[v]!
        real[v] = real[u]! - tr
        imag[v] = imag[u]! - ti
        real[u] = real[u]! + tr
        imag[u] = imag[u]! + ti
        const nextWr = wr * wStepR - wi * wStepI
        wi = wr * wStepI + wi * wStepR
        wr = nextWr
      }
    }
  }

  const halfN = n >> 1
  const mag = new Float32Array(halfN)
  const scale = 2 / n
  for (let i = 0; i < halfN; i++) {
    mag[i] = Math.hypot(real[i]!, imag[i]!) * scale
  }
  return { mag, fftSize: n }
}

export function analyzeAudioPcm(pcm: Float32Array, sampleRate = 48000): AudioLipSyncSample {
  if (pcm.length === 0 || sampleRate <= 0) return REST_SAMPLE
  let sumSq = 0
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i]!
    sumSq += v * v
  }
  const rms = Math.sqrt(sumSq / pcm.length)
  const level = clamp((rms - 0.015) * 4.4, 0, 1)
  if (level <= 0.015) return REST_SAMPLE
  if (pcm.length < 64) {
    const shape = VOWEL_SHAPES.A
    return {
      level,
      vowel: 'A',
      openY: shape.openY * level,
      form: shape.form * level,
      funnel: shape.funnel * level,
    }
  }
  const { mag, fftSize } = radix2FftMag(pcm)
  return analyzeAudioSpectrum(mag, sampleRate, fftSize, 'linear', level)
}

interface ActiveSpeech {
  readonly text: string
  readonly segments: readonly LipSyncSegment[]
  readonly duration: number
  readonly intensity: number
  readonly onProgress?: (charIndex: number, progress: number) => void
  readonly onComplete?: () => void
  elapsed: number
  lastCharIndex: number
  segmentIndex: number
}

interface OwnedAudioGraph {
  readonly source: AudioNode
  readonly analyser: AnalyserNode
  readonly context: AudioContext
  readonly ownsContext: boolean
}

export class LipSyncDriver {
  private speech: ActiveSpeech | null = null
  private audioLevel = 0
  private audioVowel: VowelId = 'A'
  private audioOpenY = 0
  private audioForm = 0
  private audioFunnel = 0
  private audioDecayTimer = 0
  private audioBuf: Uint8Array<ArrayBuffer> | null = null
  private freqBuf: Uint8Array<ArrayBuffer> | null = null
  private attachedAnalyser: AnalyserNode | null = null
  private ownedGraph: OwnedAudioGraph | null = null
  private readonly elementSources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>()

  private mixWeight = 0
  private curOpenY = 0
  private curForm = 0
  private curFunnel = 0

  speakText(text: string, options?: SpeakTextOptions): SpeakSession {
    const speed = options?.speed ?? 1.0
    const intensity = clamp(options?.intensity ?? 0.78, 0.2, 1.0)
    const { segments, duration } = buildLipSyncTimeline(text, speed)
    if (segments.length === 0 || duration <= 0) {
      this.speech = null
      options?.onComplete?.()
      return { duration: 0, text, stop: () => {} }
    }
    const active: ActiveSpeech = {
      text,
      segments,
      duration,
      intensity,
      onProgress: options?.onProgress,
      onComplete: options?.onComplete,
      elapsed: 0,
      lastCharIndex: -1,
      segmentIndex: 0,
    }
    this.speech = active
    return {
      duration,
      text,
      stop: () => {
        if (this.speech === active) this.speech = null
      },
    }
  }

  stop(): void {
    this.speech = null
    this.audioLevel = 0
    this.audioOpenY = 0
    this.audioForm = 0
    this.audioFunnel = 0
    this.audioDecayTimer = 0
  }

  setAudioLevel(level: number, vowelHint: VowelId = 'A'): void {
    const clamped = Number.isFinite(level) ? clamp(level, 0, 1) : 0
    const shape = VOWEL_SHAPES[vowelHint]
    this.audioLevel = clamped
    this.audioVowel = vowelHint
    this.audioOpenY = shape.openY * clamped
    this.audioForm = shape.form * clamped
    this.audioFunnel = shape.funnel * clamped
    this.audioDecayTimer = clamped > 0.01 ? 0.25 : 0
  }

  feedAudioPcm(pcm: Float32Array, sampleRate = 48000): AudioLipSyncSample {
    const sample = analyzeAudioPcm(pcm, sampleRate)
    this.applyAudioSample(sample)
    return sample
  }

  attachAnalyser(analyser: AnalyserNode): void {
    if (this.ownedGraph && this.ownedGraph.analyser !== analyser) {
      this.detachAudio()
    }
    this.attachedAnalyser = analyser
  }

  attachAudioElement(element: HTMLMediaElement, audioContext?: AudioContext): AnalyserNode | null {
    const Ctor =
      audioContext === undefined && typeof AudioContext !== 'undefined' ? AudioContext : null
    const ctx = audioContext ?? (Ctor ? new Ctor() : null)
    if (!ctx) return null
    this.detachAudio()
    let source = this.elementSources.get(element)
    if (!source) {
      source = ctx.createMediaElementSource(element)
      this.elementSources.set(element, source)
    }
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.55
    source.connect(analyser)
    analyser.connect(ctx.destination)
    this.ownedGraph = { source, analyser, context: ctx, ownsContext: audioContext === undefined }
    this.attachedAnalyser = analyser
    return analyser
  }

  attachMediaStream(stream: MediaStream, audioContext?: AudioContext): AnalyserNode | null {
    const Ctor =
      audioContext === undefined && typeof AudioContext !== 'undefined' ? AudioContext : null
    const ctx = audioContext ?? (Ctor ? new Ctor() : null)
    if (!ctx) return null
    this.detachAudio()
    const source = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.5
    source.connect(analyser)
    this.ownedGraph = { source, analyser, context: ctx, ownsContext: audioContext === undefined }
    this.attachedAnalyser = analyser
    return analyser
  }

  detachAudio(): void {
    if (this.ownedGraph) {
      try {
        this.ownedGraph.source.disconnect(this.ownedGraph.analyser)
      } catch {}
      try {
        this.ownedGraph.analyser.disconnect()
      } catch {}
      if (this.ownedGraph.ownsContext) {
        void this.ownedGraph.context.close()
      }
      this.ownedGraph = null
    }
    this.attachedAnalyser = null
  }

  private applyAudioSample(sample: AudioLipSyncSample): void {
    this.audioLevel = sample.level
    this.audioVowel = sample.vowel
    this.audioOpenY = sample.openY
    this.audioForm = sample.form
    this.audioFunnel = sample.funnel
    this.audioDecayTimer = sample.level > 0.01 ? 0.25 : 0
  }

  sampleAnalyser(analyser: AnalyserNode): number {
    const len = analyser.fftSize
    if (!this.audioBuf || this.audioBuf.length !== len) {
      this.audioBuf = new Uint8Array(new ArrayBuffer(len))
    }
    analyser.getByteTimeDomainData(this.audioBuf)
    let sumSq = 0
    for (let i = 0; i < len; i++) {
      const v = ((this.audioBuf[i] ?? 128) - 128) / 128
      sumSq += v * v
    }
    const normalized = clamp((Math.sqrt(sumSq / len) - 0.018) * 4.6, 0, 1)

    const binCount = analyser.frequencyBinCount
    if (binCount > 0 && typeof analyser.getByteFrequencyData === 'function') {
      if (!this.freqBuf || this.freqBuf.length !== binCount) {
        this.freqBuf = new Uint8Array(new ArrayBuffer(binCount))
      }
      analyser.getByteFrequencyData(this.freqBuf)
      const sr = analyser.context?.sampleRate ?? 48000
      const sample = analyzeAudioSpectrum(this.freqBuf, sr, len, 'byte', normalized)
      this.applyAudioSample(sample)
      return sample.level
    }

    this.setAudioLevel(normalized)
    return normalized
  }

  getLastVowel(): VowelId {
    return this.audioVowel
  }

  isSpeaking(): boolean {
    return this.speech !== null || this.audioLevel > 0.02 || this.mixWeight > 0.02
  }

  reset(): void {
    this.speech = null
    this.audioLevel = 0
    this.audioOpenY = 0
    this.audioForm = 0
    this.audioFunnel = 0
    this.audioDecayTimer = 0
    this.mixWeight = 0
    this.curOpenY = 0
    this.curForm = 0
    this.curFunnel = 0
  }

  update(model: Live2DModel, dtRaw: number): void {
    const dt = clamp(dtRaw, 0.001, 0.05)
    let targetOpenY = 0
    let targetForm = 0
    let targetFunnel = 0
    let speakingNow = false

    if (this.attachedAnalyser && !this.speech) {
      this.sampleAnalyser(this.attachedAnalyser)
    }

    if (this.speech) {
      const sp = this.speech
      sp.elapsed += dt
      if (sp.elapsed >= sp.duration) {
        const cbProgress = sp.onProgress
        const cbComplete = sp.onComplete
        const finalIndex = sp.segments.length - 1
        this.speech = null
        if (cbProgress && sp.lastCharIndex < finalIndex) cbProgress(finalIndex, 1)
        cbComplete?.()
      } else {
        speakingNow = true
        while (
          sp.segmentIndex < sp.segments.length - 1 &&
          sp.elapsed >= sp.segments[sp.segmentIndex]!.end
        ) {
          sp.segmentIndex++
        }
        const seg = sp.segments[sp.segmentIndex]!
        if (seg.charIndex !== sp.lastCharIndex) {
          sp.lastCharIndex = seg.charIndex
          sp.onProgress?.(seg.charIndex, clamp(sp.elapsed / sp.duration, 0, 1))
        }
        const segDur = Math.max(1e-4, seg.end - seg.start)
        const u = clamp((sp.elapsed - seg.start) / segDur, 0, 1)
        const env = seg.vowel === 'REST' ? 0 : Math.sin(u * Math.PI)
        const shape = VOWEL_SHAPES[seg.vowel]
        const amp = env * seg.peak * sp.intensity
        targetOpenY = shape.openY * amp
        targetForm = shape.form * amp
        targetFunnel = shape.funnel * amp
      }
    } else if (this.audioLevel > 0.015) {
      speakingNow = true
      targetOpenY = this.audioOpenY
      targetForm = this.audioForm
      targetFunnel = this.audioFunnel
      this.audioDecayTimer -= dt
      if (this.audioDecayTimer <= 0) {
        this.audioLevel = expDecay(this.audioLevel, 0, 10, dt)
        this.audioOpenY = expDecay(this.audioOpenY, 0, 10, dt)
        this.audioForm = expDecay(this.audioForm, 0, 10, dt)
        this.audioFunnel = expDecay(this.audioFunnel, 0, 10, dt)
      }
    }

    this.mixWeight = expDecay(this.mixWeight, speakingNow ? 1 : 0, speakingNow ? 24 : 12, dt)
    if (this.mixWeight < 0.005) {
      this.mixWeight = 0
      return
    }

    this.curOpenY = expDecay(this.curOpenY, targetOpenY, targetOpenY > this.curOpenY ? 30 : 18, dt)
    this.curForm = expDecay(this.curForm, targetForm, 20, dt)
    this.curFunnel = expDecay(this.curFunnel, targetFunnel, 20, dt)

    const lipGroup = model.getGroupParams('LipSync')
    for (let i = 0; i < lipGroup.length; i++) {
      model.params.add(lipGroup[i]!, this.curOpenY, this.mixWeight)
    }

    const formGroup = model.getGroupParams('LipSyncForm')
    if (formGroup.length > 0 && Math.abs(this.curForm) > 1e-4) {
      for (let i = 0; i < formGroup.length; i++) {
        model.params.add(formGroup[i]!, this.curForm, this.mixWeight * 0.5)
      }
    }

    const funnelGroup = model.getGroupParams('LipSyncFunnel')
    if (funnelGroup.length > 0 && Math.abs(this.curFunnel) > 1e-4) {
      for (let i = 0; i < funnelGroup.length; i++) {
        model.params.add(funnelGroup[i]!, this.curFunnel, this.mixWeight * 0.7)
      }
    }
  }
}
