import { io,Socket } from "socket.io-client";
import * as SecureStore from 'expo-secure-store'

let socket : Socket|null = null
let connectionPromise: Promise<Socket> | null = null
const BASE_URL = process.env.EXPO_PUBLIC_API_URL!

export const connectSocket = async():Promise<Socket> =>{
    if (socket?.connected) return socket
    if (connectionPromise) return connectionPromise

    connectionPromise = (async () => {
      const token = await SecureStore.getItemAsync('token')
      if (!token) throw new Error('Cannot connect socket without an auth token')

      const activeSocket = io(BASE_URL, {
        transports: ['websocket'],
        autoConnect: true,
        auth: { token },
      })
      socket = activeSocket

      activeSocket.on('connect', () => {
        console.log('Socket connected:', activeSocket.id)
      })
      activeSocket.on('disconnect', () => {
        console.log('Socket disconnected')
      })

      return new Promise<Socket>((resolve, reject) => {
        activeSocket.once('connect', () => {
          connectionPromise = null
          resolve(activeSocket)
        })
        activeSocket.once('connect_error', (error) => {
          connectionPromise = null
          socket = null
          reject(error)
        })
      })
    })().catch((error) => {
      connectionPromise = null
      socket = null
      throw error
    })

    return connectionPromise
}

export const getSocket = (): Socket | null => socket

export const disconnectSocket = () => {
  socket?.disconnect()
  socket = null
  connectionPromise = null
}
