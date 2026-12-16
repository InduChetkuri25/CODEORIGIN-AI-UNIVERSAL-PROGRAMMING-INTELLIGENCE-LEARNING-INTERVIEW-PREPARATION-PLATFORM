// Executed in an opaque-origin frame. Only the parent's private port can carry results.
window.addEventListener('message', event => {
  if (event.source !== parent || event.ports.length !== 1) return
  const { workerSource, ...request } = event.data
  const port = event.ports[0]
  const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }))
  try {
    const worker = new Worker(url)
    window.addEventListener('pagehide', () => worker.terminate(), { once: true })
    const channel = new MessageChannel()
    channel.port1.onmessage = message => port.postMessage(message.data)
    worker.onerror = error => port.postMessage({ error: error.message || 'Worker failed to start.' })
    worker.postMessage(request, [channel.port2, ...Object.values(request.assets)])
  } catch (error) {
    port.postMessage({ error: String(error) })
  } finally {
    URL.revokeObjectURL(url)
  }
}, { once: true })
