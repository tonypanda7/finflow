import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView, Modal
} from 'react-native'
import { Sparkles, Mail, Lock } from 'lucide-react-native'
import * as WebBrowser from 'expo-web-browser'
import * as AuthSession from 'expo-auth-session'
import * as SecureStore from 'expo-secure-store'
import { useAuth } from '../../hooks/useauth'
import { useTheme } from '../../theme/ThemeContext'
import { fonts, RED } from '../../theme/color'
import { authAPI } from '../../services/api'

WebBrowser.maybeCompleteAuthSession()

export default function SignInScreen({ navigation }: any) {
  const { colors } = useTheme()
  const styles = createStyles(colors)
  const { signIn, googleSignIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  // Focus States for Inputs
  const [emailFocused, setEmailFocused] = useState(false)
  const [passwordFocused, setPasswordFocused] = useState(false)

  // Forgot Password States
  const [forgotModalVisible, setForgotModalVisible] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotEmailFocused, setForgotEmailFocused] = useState(false)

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
        if (res.isNewUser) {
          await SecureStore.setItemAsync(`hasSeenOnboarding_${res.user.id}`, 'false')
          navigation.navigate('Intro')
        } else {
          await SecureStore.setItemAsync(`hasSeenOnboarding_${res.user.id}`, 'true')
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Google sign in failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }
    try {
      setLoading(true)
      const res = await signIn(email, password)
      if (res?.user?.id) {
        await SecureStore.setItemAsync(`hasSeenOnboarding_${res.user.id}`, 'true')
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Sign in failed')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!forgotEmail.trim()) {
      Alert.alert('Error', 'Please enter your email address.')
      return
    }

    try {
      setForgotLoading(true)
      await authAPI.forgotPassword(forgotEmail.trim())
      Alert.alert(
        'Email Dispatched',
        'If this email is associated with a FinFlow account, a password reset link has been dispatched to your inbox.',
        [{ text: 'OK', onPress: () => {
          setForgotModalVisible(false)
          setForgotEmail('')
        }}]
      )
    } catch (err: any) {
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to submit password reset request. Please check your connection.'
      )
    } finally {
      setForgotLoading(false)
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
          <Text style={styles.title}>FinFlow</Text>
          <Text style={styles.subtitle}>Your AI Personal Finance Companion</Text>
        </View>

        {/* Inputs */}
        <View style={styles.form}>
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

          {/* Trigger Forgot Password Modal */}
          <TouchableOpacity 
            onPress={() => {
              if (email) setForgotEmail(email)
              setForgotModalVisible(true)
            }} 
            activeOpacity={0.7} 
            style={styles.forgotBtn}
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        {/* Sign In Button */}
        <TouchableOpacity style={styles.btn} onPress={handleSignIn} disabled={loading} activeOpacity={0.8}>
          {loading ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text style={styles.btnText}>Sign In</Text>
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
        <TouchableOpacity onPress={() => navigation.navigate('Register')} activeOpacity={0.7}>
          <Text style={styles.link}>
            Don't have an account? <Text style={{ color: RED, fontFamily: fonts.bodyBold }}>Register</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Forgot Password Modal */}
      <Modal visible={forgotModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Reset Password</Text>
            <Text style={[styles.modalSubtitle, { color: colors.mutedForeground }]}>
              Enter your email address and we'll send you a web link to choose a new password.
            </Text>

            <View style={[styles.modalInputContainer, forgotEmailFocused && styles.inputFocused]}>
              <Mail size={18} color={forgotEmailFocused ? RED : colors.mutedForeground} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email Address"
                placeholderTextColor={colors.mutedForeground}
                value={forgotEmail}
                onChangeText={setForgotEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                onFocus={() => setForgotEmailFocused(true)}
                onBlur={() => setForgotEmailFocused(false)}
              />
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalBtnCancel, { borderColor: colors.border }]} 
                onPress={() => {
                  setForgotModalVisible(false)
                  setForgotEmail('')
                }}
                disabled={forgotLoading}
              >
                <Text style={[styles.modalBtnCancelText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalBtnSubmit, { backgroundColor: RED }]} 
                onPress={handleForgotPassword}
                disabled={forgotLoading}
              >
                {forgotLoading ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.modalBtnSubmitText}>Send Link</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -4,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    color: '#888888',
    fontFamily: fonts.bodyBold,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    fontFamily: fonts.bodyBold,
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    fontFamily: fonts.body,
    lineHeight: 20,
    marginBottom: 20,
  },
  modalInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
    height: 56,
    marginBottom: 24,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBtnCancel: {
    borderWidth: 1.5,
  },
  modalBtnCancelText: {
    fontWeight: '600',
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  modalBtnSubmit: {
    shadowColor: RED,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  modalBtnSubmitText: {
    color: '#ffffff',
    fontWeight: '700',
    fontFamily: fonts.bodyBold,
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