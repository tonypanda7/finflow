import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator, PermissionsAndroid, Platform
} from 'react-native'
import { userAPI } from '../../services/api'
import { useTheme } from '../../theme/ThemeContext'
import { fonts } from '../../theme/color'
import { useAuth } from '../../hooks/useauth'
import { scheduleDailyReviewNotification, requestNotificationPermission } from '../../services/notifications'

const TIME_OPTIONS = [
  { label: 'Morning',   time: '09:00', icon: '🌅', desc: '9:00 AM' },
  { label: 'Afternoon', time: '14:00', icon: '☀️',  desc: '2:00 PM' },
  { label: 'Evening',   time: '20:00', icon: '🌆', desc: '8:00 PM' },
  { label: 'Night',     time: '22:00', icon: '🌙', desc: '10:00 PM' },
]

export default function SetupReviewTimeScreen({ navigation }: any) {
  const { colors } = useTheme()
  const { updateUser } = useAuth()
  const styles = createStyles(colors)
  const [selected, setSelected] = useState<string | null>(null)
  const [loading,  setLoading]  = useState(false)

  const checkAndRequestPermissions = async (): Promise<boolean> => {
    let smsGranted = true
    let notificationGranted = true

    // 1. Request SMS Permission (Android only)
    if (Platform.OS === 'android') {
      const smsStatus = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS)
      if (!smsStatus) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_SMS,
          {
            title: 'SMS Read Permission',
            message: 'FinFlow reads your SMS inbox to automatically detect bank transactions. Your SMS data is never stored.',
            buttonPositive: 'Allow',
            buttonNegative: 'Deny',
          }
        )
        smsGranted = result === PermissionsAndroid.RESULTS.GRANTED
      }
    }

    // 2. Request Notification Permission
    notificationGranted = await requestNotificationPermission()

    // 3. If any permission is denied, show warning alert with Retry / Cancel
    if (!smsGranted || !notificationGranted) {
      return new Promise<boolean>((resolve) => {
        Alert.alert(
          'Permissions Required',
          'FinFlow works best with SMS and Notification permissions. Without these, automatic expense tracking and review reminders will not be available.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => resolve(false), // User accepts proceeding without permissions
            },
            {
              text: 'Retry',
              onPress: async () => {
                const retryResult = await checkAndRequestPermissions()
                resolve(retryResult)
              },
            },
          ],
          { cancelable: false }
        )
      })
    }

    return true
  }

  const handleContinue = async () => {
    try {
      setLoading(true)
      
      // Request SMS and Notification permissions
      await checkAndRequestPermissions()

      if (selected) {
        const hasNotificationPermission = await requestNotificationPermission()
        if (!hasNotificationPermission) {
          Alert.alert(
            'Daily Review Time Disabled',
            'Since notification permission was not granted, your daily review time could not be set. You can configure this later in Settings once notifications are enabled.',
            [
              {
                text: 'OK',
                onPress: () => {
                  navigation.replace('AppTabs')
                }
              }
            ]
          )
          return
        }

        const res = await userAPI.updateSettings(selected)
        await updateUser(res.data.user)
        await scheduleDailyReviewNotification(selected)
      }
      // Navigate to main app — navigation handles the switch automatically
      navigation.replace('AppTabs')
    } catch {
      Alert.alert('Error', 'Could not save preference. You can set it later in Settings.')
      navigation.replace('AppTabs')
    } finally {
      setLoading(false)
    }
  }


  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.emoji}>⏰</Text>
      <Text style={styles.title}>When should we remind you to review transactions?</Text>
      <Text style={styles.subtitle}>
        Every day at your chosen time, we'll notify you to review and categorize uncategorized transactions.
      </Text>

      <View style={styles.options}>
        {TIME_OPTIONS.map(opt => (
          <TouchableOpacity
            key={opt.time}
            style={[styles.option, selected === opt.time && styles.optionSelected]}
            onPress={() => setSelected(opt.time)}
          >
            <Text style={styles.optionIcon}>{opt.icon}</Text>
            <View style={styles.optionText}>
              <Text style={[styles.optionLabel, selected === opt.time && styles.optionLabelSelected]}>
                {opt.label}
              </Text>
              <Text style={styles.optionDesc}>{opt.desc}</Text>
            </View>
            {selected === opt.time && <Text style={styles.check}>✓</Text>}
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.btn, !selected && styles.btnSecondary]}
        onPress={handleContinue}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.btnText}>{selected ? 'Save & Continue' : 'Skip for now'}</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  )
}

const createStyles = (colors: any) => StyleSheet.create({
  container:           { flexGrow: 1, padding: 24, justifyContent: 'center', backgroundColor: colors.background },
  emoji:               { fontSize: 48, textAlign: 'center', marginBottom: 16 },
  title:               { fontSize: 22, fontWeight: '700', color: colors.foreground, textAlign: 'center', marginBottom: 8, fontFamily: fonts.bodyBold },
  subtitle:            { fontSize: 14, color: colors.mutedForeground, textAlign: 'center', lineHeight: 20, marginBottom: 32, fontFamily: fonts.body },
  options:             { gap: 12, marginBottom: 32 },
  option:              { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 16, borderWidth: 1.5, borderColor: colors.border },
  optionSelected:      { borderColor: colors.foreground, backgroundColor: colors.muted },
  optionIcon:          { fontSize: 28, marginRight: 14 },
  optionText:          { flex: 1 },
  optionLabel:         { fontSize: 15, fontWeight: '600', color: colors.foreground, fontFamily: fonts.bodySemi },
  optionLabelSelected: { color: colors.foreground },
  optionDesc:          { fontSize: 13, color: colors.mutedForeground, marginTop: 2, fontFamily: fonts.body },
  check:               { fontSize: 18, color: colors.foreground },
  btn:                 { backgroundColor: colors.foreground, borderRadius: 12, padding: 16, alignItems: 'center' },
  btnSecondary:        { backgroundColor: colors.muted },
  btnText:             { color: colors.card, fontWeight: '600', fontSize: 16, fontFamily: fonts.bodyBold },
})
