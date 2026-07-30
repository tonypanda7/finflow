import React, { useState, useCallback } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Modal, ActivityIndicator, Platform, PermissionsAndroid } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import {
  Sun, Moon, Sparkles, CreditCard, RefreshCw, Bell, SlidersHorizontal,
  ChevronRight, Clock, LogOut,
} from 'lucide-react-native'
import { useAuth } from '../../hooks/useauth'
import { useTheme } from '../../theme/ThemeContext'
import { fonts, RED } from '../../theme/color'
import { reviewAPI, userAPI } from '../../services/api'
import { triggerManualSmsSync } from '../../utils/smsSync'
import { scheduleDailyReviewNotification, requestNotificationPermission } from '../../services/notifications'

function SettingRow({
  icon: Icon, label, sub, badge, onPress, right, colors,
}: {
  icon: React.ComponentType<any>; label: string; sub?: string
  badge?: string; onPress?: () => void; right?: React.ReactNode; colors: any
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
      style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View style={[styles.iconBox, { backgroundColor: colors.muted }]}>
        <Icon size={18} color={colors.foreground} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={[styles.bodyBold, { color: colors.foreground, fontFamily: fonts.bodySemi }]}>{label}</Text>
        {sub && <Text style={[styles.caption, { color: colors.mutedForeground, marginTop: 2, fontFamily: fonts.body }]}>{sub}</Text>}
      </View>
      {right}
      {badge && (
        <View style={[styles.badge, { backgroundColor: RED, marginLeft: 8 }]}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      {onPress && <ChevronRight size={16} color={colors.mutedForeground} style={{ marginLeft: 4 }} />}
    </TouchableOpacity>
  )
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))

export default function SettingsScreen({ navigation }: any) {
  const { user, signOut, updateUser } = useAuth()
  const { colors, dark, toggleDark } = useTheme()
  const [reviewCount, setReviewCount] = useState(0)

  const [timePickerVisible, setTimePickerVisible] = useState(false)
  const [selectedHour, setSelectedHour] = useState('12')
  const [selectedMinute, setSelectedMinute] = useState('00')
  const [savingTime, setSavingTime] = useState(false)

  const openTimePicker = () => {
    const currentTime = (user as any)?.dailyReviewTime || '12:00'
    const [h, m] = currentTime.split(':')
    setSelectedHour(h || '12')
    setSelectedMinute(m || '00')
    setTimePickerVisible(true)
  }

  const handleSaveTime = async () => {
    try {
      setSavingTime(true)

      // Enforce notification permission before setting daily review time
      const hasPermission = await requestNotificationPermission()
      if (!hasPermission) {
        Alert.alert(
          'Notification Permission Required',
          'FinFlow needs notification permission to send you daily review reminders. Please enable notifications in your phone Settings to set a daily review time.',
          [{ text: 'OK' }]
        )
        return
      }

      const timeStr = `${selectedHour}:${selectedMinute}`
      const res = await userAPI.updateSettings(timeStr)
      await updateUser(res.data.user)
      await scheduleDailyReviewNotification(timeStr)
      setTimePickerVisible(false)
    } catch (err) {
      Alert.alert('Error', 'Failed to save daily review time preference')
    } finally {
      setSavingTime(false)
    }
  }

  const handleManualSmsSync = async () => {
    await triggerManualSmsSync(fetchReviewCount)
  }

  const fetchReviewCount = async () => {
    try {
      const res = await reviewAPI.getCount()
      setReviewCount(res.data.transactionsCount || 0)
    } catch (err) {
      console.log('Error fetching review count in settings:', err)
    }
  }

  useFocusEffect(useCallback(() => { fetchReviewCount() }, []))

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of your account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut()
          } catch (err) {
            Alert.alert('Error', 'Failed to sign out')
          }
        },
      },
    ])
  }

  const dailyReviewTime = (user as any)?.dailyReviewTime || 'Not set'

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
      <Text style={[styles.display, { color: colors.foreground, fontFamily: fonts.display, marginBottom: 20 }]}>Settings</Text>

      {/* Profile */}
      <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border, marginBottom: 20 }]}>
        <View style={[styles.avatar, { backgroundColor: RED }]}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() || 'U'}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.bodyBold, { color: colors.foreground, fontFamily: fonts.bodySemi }]}>{user?.name || 'User'}</Text>
          <Text style={[styles.caption, { color: colors.mutedForeground, marginTop: 2, fontFamily: fonts.body }]}>{user?.email || 'email@example.com'}</Text>
        </View>
      </View>

      {/* Appearance */}
      <Text style={[styles.sectionCaps, { color: colors.mutedForeground, fontFamily: fonts.bodyBold }]}>APPEARANCE</Text>
      <TouchableOpacity
        onPress={toggleDark}
        activeOpacity={0.7}
        style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border, marginBottom: 16 }]}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.muted }]}>
          {dark ? <Moon size={18} color={colors.foreground} /> : <Sun size={18} color={colors.foreground} />}
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.bodyBold, { color: colors.foreground, fontFamily: fonts.bodySemi }]}>Dark Mode</Text>
          <Text style={[styles.caption, { color: colors.mutedForeground, marginTop: 2, fontFamily: fonts.body }]}>
            {dark ? 'Dark theme enabled' : 'Light theme enabled'}
          </Text>
        </View>
        <View
          style={[styles.toggle, { backgroundColor: dark ? '#22c55e' : colors.muted }]}
        >
          <View style={[styles.toggleThumb, { backgroundColor: '#ffffff', transform: [{ translateX: dark ? 22 : 2 }] }]} />
        </View>
      </TouchableOpacity>

      {/* AI Classification */}
      <Text style={[styles.sectionCaps, { color: colors.mutedForeground, fontFamily: fonts.bodyBold }]}>AI CLASSIFICATION</Text>
      <TouchableOpacity
        onPress={() => navigation.navigate('Review')}
        activeOpacity={0.7}
        style={[styles.row, { backgroundColor: colors.card, borderColor: RED + '30', marginBottom: 16 }]}
      >
        <View style={[styles.iconBox, { backgroundColor: RED + '18' }]}>
          <Sparkles size={18} color={RED} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.bodyBold, { color: colors.foreground, fontFamily: fonts.bodySemi }]}>AI Pending Review</Text>
          <Text style={[styles.caption, { color: colors.mutedForeground, marginTop: 2, fontFamily: fonts.body }]}>Transactions needing your classification</Text>
        </View>
        {reviewCount > 0 && (
          <View style={[styles.badge, { backgroundColor: RED, marginRight: 6 }]}>
            <Text style={styles.badgeText}>{reviewCount}</Text>
          </View>
        )}
        <ChevronRight size={16} color={colors.mutedForeground} />
      </TouchableOpacity>

      {/* Accounts */}
      <Text style={[styles.sectionCaps, { color: colors.mutedForeground, fontFamily: fonts.bodyBold }]}>ACCOUNTS</Text>
      <SettingRow icon={CreditCard} label="Connected Accounts" sub="View and manage linked bank accounts" onPress={() => navigation.navigate('Accounts')} colors={colors} />
      <SettingRow icon={RefreshCw} label="Sync SMS" sub="Import transactions from bank SMS" onPress={handleManualSmsSync} colors={colors} />
      <SettingRow
        icon={Clock}
        label="Daily Review Time"
        sub="When you get notified to check transactions"
        onPress={openTimePicker}
        colors={colors}
        right={<Text style={[styles.caption, { color: colors.mutedForeground, marginRight: 6, fontFamily: fonts.bodyMedium }]}>{dailyReviewTime}</Text>}
      />

      {/* Notifications */}
      <Text style={[styles.sectionCaps, { color: colors.mutedForeground, marginTop: 4, fontFamily: fonts.bodyBold }]}>NOTIFICATIONS</Text>
      <SettingRow icon={Bell} label="Bills & Reminders" sub="Managed from the Budget tab" colors={colors} />

      {/* App */}
      <Text style={[styles.sectionCaps, { color: colors.mutedForeground, marginTop: 4, fontFamily: fonts.bodyBold }]}>APP</Text>
      <SettingRow icon={SlidersHorizontal} label="Preferences" sub="Currency, categories, export" colors={colors} />

      {/* Sign out — existing critical functionality, kept from prior UI */}
      <TouchableOpacity onPress={handleSignOut} activeOpacity={0.8} style={[styles.row, styles.signOut, { marginTop: 12 }]}>
        <View style={[styles.iconBox, { backgroundColor: '#fee2e2' }]}>
          <LogOut size={18} color="#ef4444" />
        </View>
        <Text style={[styles.bodyBold, { color: '#ef4444', marginLeft: 12, fontFamily: fonts.bodySemi }]}>Sign Out</Text>
      </TouchableOpacity>
      </ScrollView>

      {/* Daily Review Time Custom Modal Time Picker */}
      <Modal visible={timePickerVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: fonts.bodyBold }]}>Daily Review Time</Text>
            <Text style={[styles.modalSubtitle, { color: colors.mutedForeground, fontFamily: fonts.body }]}>
              Set any time to receive your daily transaction review reminder.
            </Text>

            {/* Digital Display */}
            <View style={[styles.digitalDisplay, { backgroundColor: colors.muted }]}>
              <Text style={[styles.digitalText, { color: colors.foreground, fontFamily: fonts.monoSemi }]}>
                {selectedHour} : {selectedMinute}
              </Text>
            </View>

            {/* Selector Columns */}
            <View style={styles.pickerColumns}>
              {/* Hours Column */}
              <View style={styles.columnContainer}>
                <Text style={[styles.columnHeader, { color: colors.mutedForeground, fontFamily: fonts.bodySemi }]}>HOUR</Text>
                <ScrollView style={[styles.columnScroll, { borderColor: colors.border }]} showsVerticalScrollIndicator={false}>
                  {HOURS.map(h => {
                    const isSel = selectedHour === h
                    return (
                      <TouchableOpacity
                        key={h}
                        onPress={() => setSelectedHour(h)}
                        style={[styles.timeItem, isSel && { backgroundColor: colors.foreground }]}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.timeItemText, { color: isSel ? colors.background : colors.foreground, fontFamily: isSel ? fonts.bodyBold : fonts.body }]}>
                          {h}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </ScrollView>
              </View>

              {/* Minutes Column */}
              <View style={styles.columnContainer}>
                <Text style={[styles.columnHeader, { color: colors.mutedForeground, fontFamily: fonts.bodySemi }]}>MINUTE</Text>
                <ScrollView style={[styles.columnScroll, { borderColor: colors.border }]} showsVerticalScrollIndicator={false}>
                  {MINUTES.map(m => {
                    const isSel = selectedMinute === m
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setSelectedMinute(m)}
                        style={[styles.timeItem, isSel && { backgroundColor: colors.foreground }]}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.timeItemText, { color: isSel ? colors.background : colors.foreground, fontFamily: isSel ? fonts.bodyBold : fonts.body }]}>
                          {m}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </ScrollView>
              </View>
            </View>

            {/* Buttons */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                onPress={() => setTimePickerVisible(false)}
                style={[styles.modalBtn, { backgroundColor: colors.muted }]}
                disabled={savingTime}
                activeOpacity={0.7}
              >
                <Text style={[styles.modalBtnText, { color: colors.foreground, fontFamily: fonts.bodySemi }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveTime}
                style={[styles.modalBtn, { backgroundColor: colors.foreground }]}
                disabled={savingTime}
                activeOpacity={0.7}
              >
                {savingTime ? (
                  <ActivityIndicator color={colors.background} size="small" />
                ) : (
                  <Text style={[styles.modalBtnText, { color: colors.background, fontFamily: fonts.bodyBold }]}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 100 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 8 },
  iconBox: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatar: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  toggle: { width: 48, height: 26, borderRadius: 13, justifyContent: 'center' },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, position: 'absolute' },
  signOut: { backgroundColor: '#fef2f2', borderColor: '#fee2e2' },
  display: { fontSize: 30 },
  sectionCaps: { fontSize: 11, letterSpacing: 1.5, marginBottom: 8, paddingHorizontal: 4 },
  bodyBold: { fontSize: 14 },
  caption: { fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 320, borderRadius: 24, padding: 24, alignItems: 'stretch' },
  modalTitle: { fontSize: 18, textAlign: 'center', marginBottom: 8 },
  modalSubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 18, marginBottom: 18 },
  digitalDisplay: { paddingVertical: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  digitalText: { fontSize: 28, letterSpacing: 1 },
  pickerColumns: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, height: 160, marginBottom: 20 },
  columnContainer: { flex: 1, alignItems: 'center' },
  columnHeader: { fontSize: 10, letterSpacing: 1, marginBottom: 8 },
  columnScroll: { width: '100%', borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  timeItem: { width: '100%', height: 36, justifyContent: 'center', alignItems: 'center' },
  timeItemText: { fontSize: 14 },
  modalButtons: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  modalBtnText: { fontSize: 14 },
})