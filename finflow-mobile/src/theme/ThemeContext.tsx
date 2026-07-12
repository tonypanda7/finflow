import React, { createContext, useContext, useEffect, useState } from 'react'
import * as SecureStore from 'expo-secure-store'
import { lightColors, darkColors } from './color'

type ThemeContextType = {
  dark: boolean
  toggleDark: () => void
  colors: typeof lightColors
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    SecureStore.getItemAsync('darkMode').then(v => { if (v === '1') setDark(true) })
  }, [])

  const toggleDark = () => {
    setDark(prev => {
      const next = !prev
      SecureStore.setItemAsync('darkMode', next ? '1' : '0')
      return next
    })
  }

  return (
    <ThemeContext.Provider value={{ dark, toggleDark, colors: dark ? darkColors : lightColors }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}