import WebSocket, { WebSocketServer } from 'ws'
import chokidar from 'chokidar'
import path from 'path'

const HMR_PORT = 8090
const RELOAD_DELAY = 1000

// Create WebSocket server
const wss = new WebSocketServer({ port: HMR_PORT })

console.log(`🔥 HMR Server running on port ${HMR_PORT}`)

// Track connected clients
const clients = new Set()

wss.on('connection', (ws) => {
  clients.add(ws)
  console.log('📱 Extension connected to HMR server')

  ws.on('close', () => {
    clients.delete(ws)
    console.log('📱 Extension disconnected from HMR server')
  })

  ws.on('error', (error) => {
    console.error('WebSocket error:', error)
    clients.delete(ws)
  })
})

// Watch built extension output so reload signals fire only after Vite emits fresh files.
const watcher = chokidar.watch(['dist/**/*'], {
  ignored: ['**/node_modules/**', '**/.git/**'],
  persistent: true,
})

let reloadTimeout

const broadcastReload = () => {
  console.log('🔄 Broadcasting reload signal...')
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: 'reload' }))
    }
  })
}

const scheduleReload = (filePath) => {
  console.log(`📝 File changed: ${filePath}`)

  // Debounce reload signals
  clearTimeout(reloadTimeout)
  reloadTimeout = setTimeout(broadcastReload, RELOAD_DELAY)
}

watcher.on('add', scheduleReload)
watcher.on('change', scheduleReload)
watcher.on('unlink', scheduleReload)

watcher.on('ready', () => {
  console.log('👀 Watching for file changes...')
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down HMR server...')
  watcher.close()
  wss.close()
  process.exit(0)
})
