// HMR Client for Chrome Extension Development
const HMR_PORT = 8090
const RECONNECT_DELAY = 2000

class HMRClient {
  private ws: WebSocket | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  //@ts-ignore
  private isConnected = false

  constructor() {
    this.connect()
  }

  private connect(): void {
    try {
      this.ws = new WebSocket(`ws://localhost:${HMR_PORT}`)

      this.ws.onopen = () => {
        console.log('🔥 Connected to HMR server')
        this.isConnected = true
        this.clearReconnectTimer()
      }

      this.ws.onmessage = (event) => {
        const message = JSON.parse(event.data)

        if (message.type === 'reload') {
          console.log('🔄 Reloading extension...')
          this.reloadExtension()
        }
      }

      this.ws.onclose = () => {
        console.log('💔 Disconnected from HMR server')
        this.isConnected = false
        this.scheduleReconnect()
      }

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error)
        this.isConnected = false
        this.scheduleReconnect()
      }
    } catch (error) {
      console.error('Failed to connect to HMR server:', error)
      this.scheduleReconnect()
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer()
    this.reconnectTimer = setTimeout(() => {
      console.log('🔄 Attempting to reconnect to HMR server...')
      this.connect()
    }, RECONNECT_DELAY)
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private reloadExtension(): void {
    if (typeof window !== 'undefined' && typeof window.location !== 'undefined') {
      window.location.reload()
      return
    }

    if (typeof chrome !== 'undefined' && chrome.runtime?.reload) {
      chrome.runtime.reload()
    }
  }

  public disconnect(): void {
    this.clearReconnectTimer()
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }
}

// Initialize HMR client only in development
if (import.meta.env.MODE === 'development') {
  const hmrClient = new HMRClient()

  if (typeof window !== 'undefined') {
    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
      hmrClient.disconnect()
    })
  }
}

export default HMRClient
