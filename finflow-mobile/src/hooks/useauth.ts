import { useState, useEffect } from 'react'
import * as SecureStore from 'expo-secure-store'
import { authAPI } from '../services/api'

interface User {
  id: string
  name: string
  email: string
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // On app start — check if token already exists in secure storage
  // If yes, user is already logged in, skip auth screens
    useEffect(() => {
    const loadToken = async () => {
      try {
        const stored = await SecureStore.getItemAsync('token')
        const storedUser = await SecureStore.getItemAsync('user')
        if (stored && storedUser) {
          setToken(stored)
          setUser(JSON.parse(storedUser))
        }
      } catch (error) {
        console.error("SecureStore load failed:", error)
      } finally {
        setLoading(false)
      }
    }
    loadToken()
  }, [])
  const register = async (name: string, email: string, password: string) => {
    const res = await authAPI.register(name, email, password)
    const { token, user } = res.data
    await SecureStore.setItemAsync('token', token)
    await SecureStore.setItemAsync('user', JSON.stringify(user))
    setToken(token)
    setUser(user)
    return res.data
  }

  const signIn = async (email: string, password: string) => {
    const res = await authAPI.signIn(email, password)
    const { token, user } = res.data
    await SecureStore.setItemAsync('token', token)
    await SecureStore.setItemAsync('user', JSON.stringify(user))
    setToken(token)
    setUser(user)
    return res.data
  }

  const signOut = async () => {
    await SecureStore.deleteItemAsync('token')
    await SecureStore.deleteItemAsync('user')
    setToken(null)
    setUser(null)
  }

  return { user, token, loading, register, signIn, signOut }
}