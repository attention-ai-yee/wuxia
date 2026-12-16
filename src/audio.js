export class Sound {
  start(volume) {
    if (this.ctx) {
      this.ctx.resume()
      return
    }
    const ctx = (this.ctx = new AudioContext())
    this.main = ctx.createGain()
    this.main.gain.value = volume
    this.main.connect(ctx.destination)
    const delay = ctx.createDelay()
    delay.delayTime.value = 0.33
    const tail = ctx.createGain()
    tail.gain.value = 0.27
    delay.connect(tail)
    tail.connect(delay)
    tail.connect(this.main)
    this.delay = delay
    const noise = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate))
    let a = noise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    let i = 0
    const play = () => {
      if (ctx.state !== 'running' || !this.main.gain.value) return
      let notes = [0, 7, 12, 14, 16, 19, 21, 24],
        melody = [
          2, 4, 5, 3, 2, 1, 0, 1, 3, 4, 3, 2, 1, 0, 2, 1, 3, 5, 7, 6, 5, 3, 4, 2, 1, 0, 1, 2, 3, 1, 0, 0,
        ]
      let n = 146.83 * 2 ** (notes[melody[i % 32]] / 12)
      if (i % 8 !== 7) {
        this.tone(n, n * 0.996, 2.3, 0.098, 'sine', true)
        this.tone(n * 2, n * 1.994, 0.73, 0.027, 'triangle', true)
        this.tone(n * 3, n * 3, 0.19, 0.012, 'sine', true)
      }
      if (i % 4 === 0) this.tone([73.41, 55, 65.41, 49][(i / 4) % 4], 73.41, 3.6, 0.067, 'sine', true)
      if (this.combat && i % 2 === 0) this.tone(114, 43, 0.26, 0.22)
      i++
    }
    play()
    this.interval = setInterval(play, 586)
  }
  volume(n) {
    if (this.main) this.main.gain.setTargetAtTime(n, this.ctx.currentTime, 0.03)
  }
  envelope(node, dur, vol, echo = false) {
    let c = this.ctx,
      g = c.createGain(),
      t = c.currentTime
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.009)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    node.connect(g)
    g.connect(this.main)
    if (echo) g.connect(this.delay)
  }
  tone(from, to, dur, vol, type = 'sine', echo = false) {
    let c = this.ctx,
      o = c.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(from, c.currentTime)
    o.frequency.exponentialRampToValueAtTime(to, c.currentTime + dur)
    this.envelope(o, dur, vol, echo)
    o.start()
    o.stop(c.currentTime + dur)
  }
  hiss(f, to, dur, vol) {
    let c = this.ctx,
      n = c.createBufferSource(),
      b = c.createBiquadFilter()
    n.buffer = this.noise
    b.type = 'bandpass'
    b.Q.value = 1
    b.frequency.setValueAtTime(f, c.currentTime)
    b.frequency.exponentialRampToValueAtTime(to, c.currentTime + dur)
    n.connect(b)
    this.envelope(b, dur, vol)
    n.start()
    n.stop(c.currentTime + dur)
  }
  play(k) {
    if (!this.ctx || !this.main.gain.value) return
    if (k === 'foot') {
      this.hiss(420, 128, 0.124, 0.103)
      this.tone(102, 53, 0.093, 0.048)
    }
    if (k === 'splash') {
      this.hiss(1170, 486, 0.28, 0.183)
      this.tone(518, 901, 0.084, 0.047)
    }
    if (k === 'chirp') {
      this.tone(1930, 3290, 0.216, 0.037, 'sine', true)
    }
    if (k === 'slash' || k === 'dash') this.hiss(1850, 165, 0.35, 0.59)
    if (k === 'wound' || k === 'strike') {
      this.tone(178, 41, 0.246, 0.48)
      this.hiss(3200, 610, 0.19, 0.62)
    }
    if (k === 'wind') this.tone(180, 480, 0.49, 0.087, 'triangle')
    if (k === 'parry' || k === 'block' || k === 'break' || k === 'ultimate') {
      this.hiss(5100, 1240, 0.32, 0.52)
      for (let f of [740, 1120, 1880, 3310]) this.tone(f, f * 0.98, 0.88, 0.093, 'sine', true)
    }
    if (k === 'ui' || k === 'win') this.tone(587, 585, 0.59, 0.21, 'sine', true)
    if (k === 'win') this.tone(880, 880, 2.4, 0.18, 'sine', true)
    if (k === 'loss') this.tone(146, 56, 2.2, 0.22, 'triangle', true)
  }
}
