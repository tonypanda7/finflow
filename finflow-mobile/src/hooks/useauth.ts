import React, { createContext, useContext, useState, useEffect } from 'react'
import * as SecureStore from 'expo-secure-store'
import { authAPI, api } from '../services/api'
import { disconnectSocket } from '../services/Socket'

interface User {
  id: string
  name: string
  email: string
  dailyReviewTime?: string | null
}

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  register: (name: string, email: string, password: string) => Promise<any>
  signIn: (email: string, password: string) => Promise<any>
  googleSignIn: (idToken: string) => Promise<any>
  signOut: () => Promise<void>
  updateUser: (updatedUser: User) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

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
    const { token: tokenVal, user: userVal } = res.data
    await SecureStore.setItemAsync('token', tokenVal)
    await SecureStore.setItemAsync('user', JSON.stringify(userVal))
    setToken(tokenVal)
    setUser(userVal)
    return res.data
  }

  const signIn = async (email: string, password: string) => {
    const res = await authAPI.signIn(email, password)
    const { token: tokenVal, user: userVal } = res.data
    await SecureStore.setItemAsync('token', tokenVal)
    await SecureStore.setItemAsync('user', JSON.stringify(userVal))
    setToken(tokenVal)
    setUser(userVal)
    return res.data
  }

  const googleSignIn = async (idToken: string) => {
    const res = await authAPI.googleLogin(idToken)
    const { token: tokenVal, user: userVal } = res.data
    await SecureStore.setItemAsync('token', tokenVal)
    await SecureStore.setItemAsync('user', JSON.stringify(userVal))
    setToken(tokenVal)
    setUser(userVal)
    return res.data
  }

  const signOut = async () => {
    disconnectSocket()
    await SecureStore.deleteItemAsync('token')
    await SecureStore.deleteItemAsync('user')
    setToken(null)
    setUser(null)
  }

  const updateUser = async (updatedUser: User) => {
    await SecureStore.setItemAsync('user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }

  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response && error.response.status === 401) {
          await signOut()
        }
        return Promise.reject(error)
      }
    )
    return () => {
      api.interceptors.response.eject(interceptor)
    }
  }, [])

  // Use React.createElement to avoid JSX tags inside a non-JSX .ts file extension
  return React.createElement(
    AuthContext.Provider,
    { value: { user, token, loading, register, signIn, googleSignIn, signOut, updateUser } },
    children
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
