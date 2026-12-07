import type { MusicId } from '../state/schema'

type Note = { n: string; d: number }

const NOTE_INDEX: Record<string, number> = {
  C: 0,
  'C#': 1,
  D: 2,
  'D#': 3,
  E: 4,
  F: 5,
  'F#': 6,
  G: 7,
  'G#': 8,
  A: 9,
  'A#': 10,
  B: 11,
}

function freq(name: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(name)
  if (!m) return 440
  const midi = NOTE_INDEX[m[1]] + (Number(m[2]) + 1) * 12
  return 440 * Math.pow(2, (midi - 69) / 12)
}

const SONGS: Record<Exclude<MusicId, 'none'>, { bpm: number; wave: OscillatorType; gain: number; notes: Note[] }> = {
  jingle: {
    bpm: 138,
    wave: 'triangle',
    gain: 0.09,
    notes: [
      ['E4', 1], ['E4', 1], ['E4', 2],
      ['E4', 1], ['E4', 1], ['E4', 2],
      ['E4', 1], ['G4', 1], ['C4', 1], ['D4', 1],
      ['E4', 4],
      ['F4', 1], ['F4', 1], ['F4', 1], ['F4', 1],
      ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 1],
      ['E4', 0.5], ['E4', 0.5], ['D4', 1], ['D4', 1], ['E4', 1], ['D4', 1],
      ['G4', 3], ['rest', 1],
    ].map(([n, d]) => ({ n: n as string, d: d as number })),
  },
  silent: {
    bpm: 72,
    wave: 'sine',
    gain: 0.11,
    notes: [
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['B4', 3],
      ['C5', 2], ['C5', 1], ['G4', 3],
      ['A4', 2], ['A4', 1], ['C5', 2], ['B4', 1],
      ['A4', 2], ['G4', 1], ['E4', 2], ['D4', 1],
      ['E4', 2], ['G4', 1], ['A4', 2], ['G4', 1],
      ['E4', 2], ['D4', 1], ['C4', 4],
    ].map(([n, d]) => ({ n: n as string, d: d as number })),
  },
  waltz: {
    bpm: 104,
    wave: 'sine',
    gain: 0.08,
    notes: [
      ['C4', 0.5], ['E4', 0.5], ['G4', 0.5], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5],
      ['A3', 0.5], ['C4', 0.5], ['E4', 0.5], ['C4', 0.5], ['E4', 0.5], ['A4', 0.5],
      ['F3', 0.5], ['A3', 0.5], ['C4', 0.5], ['A3', 0.5], ['C4', 0.5], ['F4', 0.5],
      ['G3', 0.5], ['B3', 0.5], ['D4', 0.5], ['B3', 0.5], ['D4', 0.5], ['G4', 0.5],
      ['C4', 0.5], ['E4', 0.5], ['G4', 0.5], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5],
      ['A3', 0.5], ['C4', 0.5], ['E4', 0.5], ['C4', 0.5], ['E4', 0.5], ['A4', 0.5],
      ['F3', 0.5], ['A3', 0.5], ['C4', 0.5], ['A3', 0.5], ['C4', 0.5], ['F4', 0.5],
      ['G3', 0.5], ['B3', 0.5], ['D4', 0.5], ['B3', 0.5], ['D4', 0.5], ['G4', 0.5],
    ].map(([n, d]) => ({ n: n as string, d: d as number })),
  },
}

class MusicPlayer {
  private ctx: AudioContext | null = null
  private timer: number | null = null
  private id: MusicId = 'none'
  playing = false

  private ensure(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctor()
    }
    return this.ctx
  }

  private tone(name: string, at: number, dur: number, wave: OscillatorType, gainValue: number) {
    const ctx = this.ensure()
    const f = freq(name)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = wave
    osc.frequency.value = f
    const peak = gainValue
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.08, dur * 0.92))
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + dur + 0.05)
  }

  private loop() {
    if (!this.playing || this.id === 'none') return
    const song = SONGS[this.id]
    const ctx = this.ensure()
    const beat = 60 / song.bpm
    let t = Math.max(ctx.currentTime + 0.08, 0)
    for (const note of song.notes) {
      if (note.n !== 'rest') {
        this.tone(note.n, t, note.d * beat, song.wave, song.gain)
      }
      t += note.d * beat
    }
    const wait = (t - ctx.currentTime) * 1000
    this.timer = window.setTimeout(() => this.loop(), Math.max(200, wait))
  }

  play(id: MusicId) {
    if (id === 'none') {
      this.stop()
      return
    }
    this.stop()
    this.id = id
    this.playing = true
    this.ensure().resume()
    this.loop()
  }

  stop() {
    this.playing = false
    if (this.timer !== null) {
      window.clearTimeout(this.timer)
      this.timer = null
    }
  }

  /** 拆礼物的小音效 */
  chime() {
    try {
      const ctx = this.ensure()
      const now = ctx.currentTime
      ;['C5', 'E5', 'G5', 'C6'].forEach((n, i) => {
        this.tone(n, now + i * 0.09, 0.5, 'sine', 0.09)
      })
    } catch {
      /* ignore */
    }
  }
}

export const music = new MusicPlayer()