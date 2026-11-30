/**
 * Short beeps for the end of a rest. iPhones only allow sound after a tap,
 * so prime() is called from the tap that starts the timer. Plays only while
 * the app is open, and stays quiet if the phone is on silent.
 */
let ctx: AudioContext | null = null

export function primeBeep(): void {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

export function beep(times = 2): void {
  if (!ctx || ctx.state !== 'running') return
  const start = ctx.currentTime
  for (let i = 0; i < times; i++) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, start + i * 0.25)
    gain.gain.exponentialRampToValueAtTime(0.3, start + i * 0.25 + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + i * 0.25 + 0.16)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start + i * 0.25)
    osc.stop(start + i * 0.25 + 0.18)
  }
}
