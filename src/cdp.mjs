export async function cdpTargets(port) {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`)
  if (!response.ok) throw new Error(`DevTools 端口 ${port} 返回 HTTP ${response.status}`)
  const targets = await response.json()
  return targets.filter(t => t.type === 'page' && t.webSocketDebuggerUrl)
}

export async function withCdp(target, fn) {
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  const pending = new Map()
  let nextId = 1
  const ready = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  await ready
  const onMessage = event => {
    let packet
    try { packet = JSON.parse(event.data) } catch { return }
    if (packet.id && pending.has(packet.id)) {
      const { resolve, reject } = pending.get(packet.id)
      pending.delete(packet.id)
      packet.error ? reject(new Error(packet.error.message)) : resolve(packet.result)
    }
  }
  socket.addEventListener('message', onMessage)
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  try { return await fn(call) } finally { socket.close() }
}

export async function evaluateAll(port, expression) {
  const targets = await cdpTargets(port)
  const results = []
  for (const target of targets) {
    try {
      const result = await withCdp(target, call => call('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true, userGesture: true
      }))
      results.push({ target: target.title || target.url, ok: true, result })
    } catch (error) { results.push({ target: target.title || target.url, ok: false, error: String(error.message || error) }) }
  }
  return { targets, results }
}
