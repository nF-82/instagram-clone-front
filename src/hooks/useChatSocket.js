import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { API_URL } from '../config'

export default function useChatSocket(token, onRefresh) {
  const callback = useRef(onRefresh)
  const [connected, setConnected] = useState(false)
  useEffect(() => { callback.current = onRefresh }, [onRefresh])
  useEffect(() => {
    if (!token || !API_URL) return
    const socket = io(API_URL, { transports: ['websocket'], auth: { token } })
    socket.on('connect', () => { setConnected(true); callback.current('connect') })
    socket.on('disconnect', () => setConnected(false))
    socket.on('message:new', () => callback.current('message'))
    socket.on('notification:new', () => callback.current('notification'))
    return () => { socket.disconnect() }
  }, [token])
  return connected
}
