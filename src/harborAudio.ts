export function createHarborAudio() {
  const context = new AudioContext()
  const sampleCount = context.sampleRate * 5
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate)
  const signal = buffer.getChannelData(0)
  for (let i = 0; i < signal.length; i++) {
    const edge = Math.min(1, i / 96, (signal.length - 1 - i) / 96)
    signal[i] = (Math.random() * 2 - 1) * edge
  }

  const breeze = context.createBufferSource()
  breeze.buffer = buffer
  breeze.loop = true
  const highpass = context.createBiquadFilter()
  highpass.type = 'highpass'
  highpass.frequency.value = 82
  const lowpass = context.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 580
  const surf = context.createGain()
  surf.gain.value = 0.17
  const swell = context.createOscillator()
  swell.frequency.value = 0.19
  const swellDepth = context.createGain()
  swellDepth.gain.value = 0.10
  const volume = context.createGain()
  volume.gain.value = 0

  breeze.connect(highpass).connect(lowpass).connect(surf).connect(volume).connect(context.destination)
  swell.connect(swellDepth).connect(surf.gain)
  breeze.start()
  swell.start()

  async function setEnabled(enabled: boolean) {
    if (enabled) {
      await context.resume()
      volume.gain.setTargetAtTime(0.64, context.currentTime, 0.18)
    } else {
      volume.gain.cancelScheduledValues(context.currentTime)
      volume.gain.setValueAtTime(0, context.currentTime)
      await context.suspend()
    }
  }

  function dispose() {
    breeze.stop()
    swell.stop()
    void context.close().catch(() => {})
  }

  return { setEnabled, dispose }
}
