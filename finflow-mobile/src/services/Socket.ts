import { io,Socket } from "socket.io-client";
import * as SecureStore from 'expo-secure-store'

let socket : Socket|null = null
const BASE_URL = process.env.EXPO_PUBLIC_API_URL!

export const connectSocket = async():Promise<Socket> =>{
    if (socket?.connected) return socket

    socket=io(BASE_URL,{
        transports:['websocket'],
        autoConnect:true
    })

    socket.on('connect',async()=>{
        console.log('Socket connected:', socket?.id)

        const userJSON = await SecureStore.getItemAsync('user')
        if (userJSON){
            const user=JSON.parse(userJSON)
            socket?.emit('join',user.id)
        }

    })
    socket.on('disconnect', () => {
        console.log('Socket disconnected')
    })

    return socket
}

export const getSocket = (): Socket | null => socket

export const disconnectSocket = () => {
  socket?.disconnect()
  socket = null
}
