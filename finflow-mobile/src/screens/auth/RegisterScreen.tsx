import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView
} from 'react-native'
import { Sparkles, Mail, Lock, User } from 'lucide-react-native'
import * as WebBrowser from 'expo-web-browser'
import * as AuthSession from 'expo-auth-session'
import * as SecureStore from 'expo-secure-store'
import { useAuth } from '../../hooks/useauth'
import { useTheme } from '../../theme/ThemeContext'
import { fonts, RED } from '../../theme/color'

WebBrowser.maybeCompleteAuthSession()

export default function RegisterScreen({ navigation }: any) {
  const { colors } = useTheme()
  const styles = createStyles(colors)
  const { register, googleSignIn } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleGoogleSignInClick = async () => {
    try {
      setLoading(true)

      const redirectUri = AuthSession.makeRedirectUri({
        scheme: 'finflow'
      })

      const clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID
      const state = Math.random().toString(36).substring(2, 15)
      const nonce = Math.random().toString(36).substring(2, 15)

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${clientId}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&response_type=id_token` +
        `&scope=${encodeURIComponent('openid email profile')}` +
        `&state=${state}` +
        `&nonce=${nonce}`

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri)

      if (result.type === 'success') {
        const url = result.url
        const match = url.match(/id_token=([^&]+)/)
        const idToken = match ? match[1] : null

        if (idToken) {
          await handleGoogleLogin(idToken)
        } else {
          Alert.alert('Error', 'Google did not return an authentication token.')
        }
      }
    } catch (err: any) {
      console.error('[GoogleAuth] Error during redirect:', err.message)
      Alert.alert('Error', 'An error occurred during Google Sign-In.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async (idToken: string) => {
    try {
      setLoading(true)
      const res = await googleSignIn(idToken)
      if (res?.user?.id) {
        await SecureStore.setItemAsync(`hasSeenOnboarding_${res.user.id}`, 'false')
      }
      navigation.navigate('Intro')
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Google sign up failed')
    } finally {
      setLoading(false)
    }
  }

  // Focus States for Inputs
  const [nameFocused, setNameFocused] = useState(false)
  const [emailFocused, setEmailFocused] = useState(false)
  const [passwordFocused, setPasswordFocused] = useState(false)

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters')
      return
    }
    try {
      setLoading(true)
      const res = await register(name, email, password)
      if (res?.user?.id) {
        await SecureStore.setItemAsync(`hasSeenOnboarding_${res.user.id}`, 'false')
      }
      navigation.navigate('Intro')
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header Icon & Branding */}
        <View style={styles.logoContainer}>
          <View style={[styles.logoIconBg, { backgroundColor: RED + '15' }]}>
            <Sparkles size={36} color={RED} />
          </View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Start tracking your finances with FinFlow</Text>
        </View>

        {/* Inputs */}
        <View style={styles.form}>
          <View style={[styles.inputContainer, nameFocused && styles.inputFocused]}>
            <User size={18} color={nameFocused ? RED : colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor={colors.mutedForeground}
              value={name}
              onChangeText={setName}
              onFocus={() => setNameFocused(true)}
              onBlur={() => setNameFocused(false)}
            />
          </View>

          <View style={[styles.inputContainer, emailFocused && styles.inputFocused]}>
            <Mail size={18} color={emailFocused ? RED : colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
            />
          </View>

          <View style={[styles.inputContainer, passwordFocused && styles.inputFocused]}>
            <Lock size={18} color={passwordFocused ? RED : colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
            />
          </View>
        </View>

        {/* Create Button */}
        <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading} activeOpacity={0.8}>
          {loading ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text style={styles.btnText}>Create Account</Text>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          <Text style={[styles.dividerText, { color: colors.mutedForeground }]}>or</Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Google Sign In Button */}
        <TouchableOpacity 
          style={[styles.googleBtn, { borderColor: colors.border, backgroundColor: colors.card }]} 
          onPress={handleGoogleSignInClick} 
          disabled={loading} 
          activeOpacity={0.8}
        >
          <Text style={[styles.googleBtnText, { color: colors.foreground }]}>Continue with Google</Text>
        </TouchableOpacity>

        {/* Navigation Link */}
        <TouchableOpacity onPress={() => navigation.navigate('SignIn')} activeOpacity={0.7}>
          <Text style={styles.link}>
            Already have an account? <Text style={{ color: RED, fontFamily: fonts.bodyBold }}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const createStyles = (colors: any) => StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 28,
    backgroundColor: colors.background,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 36,
  },
  logoIconBg: {
    width: 72,
    height: 72,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.foreground,
    fontFamily: fonts.bodyBold,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: colors.mutedForeground,
    marginTop: 4,
    fontFamily: fonts.body,
    textAlign: 'center',
  },
  form: {
    gap: 14,
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.card,
    height: 56,
  },
  inputFocused: {
    borderColor: RED,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    color: colors.foreground,
    fontFamily: fonts.bodyMedium,
  },
  btn: {
    backgroundColor: colors.foreground,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: {
    color: colors.primaryForeground,
    fontWeight: '600',
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  link: {
    textAlign: 'center',
    marginTop: 28,
    color: colors.mutedForeground,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
  },
  dividerText: {
    paddingHorizontal: 12,
    fontSize: 13,
    fontFamily: fonts.bodyMedium,
  },
  googleBtn: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  googleBtnText: {
    fontWeight: '700',
    fontSize: 15,
    fontFamily: fonts.bodyBold,
  },
})