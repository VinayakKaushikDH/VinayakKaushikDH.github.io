// End in audio frames even when animation timers are throttled.
class Capture extends AudioWorkletProcessor {
  constructor(options) {
    super()
    this.window = options.processorOptions
  }
  process(inputs, outputs) {
    const { start, end } = this.window
    const channel = inputs[0][0]
    const from = Math.max(start, currentFrame)
    const to = Math.min(end, currentFrame + outputs[0][0].length)
    if (channel && to > from) {
      this.port.postMessage({ offset: from - start, samples: channel.slice(from - currentFrame, to - currentFrame) })
    }
    if (to < end) return true
    this.port.postMessage({ done: true })
    return false
  }
}
registerProcessor("capture", Capture)
