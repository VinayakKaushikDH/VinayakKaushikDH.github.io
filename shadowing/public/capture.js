// The render clock is shared with the scheduled reference. Keep the mic off the speakers.
class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0][0]
    if (channel) this.port.postMessage({ frame: currentFrame, channel })
    return true
  }
}
registerProcessor("capture", Capture)
