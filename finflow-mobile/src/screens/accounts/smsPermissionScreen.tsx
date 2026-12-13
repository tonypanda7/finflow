import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, Linking,
  Alert, ActivityIndicator, PermissionsAndroid, Platform
} from 'react-native'
import SmsAndroid from 'react-native-get-sms-android'
import { smsAPI } from '../../services/api'
import { connectSocket, getSocket } from '../../services/Socket'

interface SyncStat {
  importedSmsCount: number
  lastSyncedAt: string | null
}

export default function SmsPermissionScreen() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [stat, setStat] = useState<SyncStat>({ importedSmsCount: 0, lastSyncedAt: null })
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchStatus = async () => {
    try {
      const res = await smsAPI.getStatus()
      setStat(res.data)
    } catch {}
  }

  useEffect(() => {
    checkPermission()
    fetchStatus()

    connectSocket()
      .then(socket => {
        socket.on('sync_complete', ({ synced, skipped, failed }) => {
          setSyncing(false)
          if (syncTimeoutRef.current) {
            clearTimeout(syncTimeoutRef.current)
            syncTimeoutRef.current = null
          }
          let msg = `✅ ${synced} new transaction${synced !== 1 ? 's' : ''} synced`
          if (skipped > 0) msg += `\n⏭ ${skipped} skipped`
          if (failed > 0) msg += `\n❌ ${failed} failed`
          Alert.alert('Sync Complete', msg)
          fetchStatus()
        })
      })
      .catch(err => console.error('Socket error:', err))

    return () => {
      getSocket()?.off('sync_complete')
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current)
    }
  }, [])

  const checkPermission = async () => {
    if (Platform.OS !== 'android') return setHasPermission(false)
    const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS)
    setHasPermission(granted)
  }

  const requestPermission = async () => {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      {
        title: 'SMS Read Permission',
        message:
          'FinFlow reads your inbox to auto-import bank transactions. Your SMS is never stored.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny'
      }
    )
    const granted = result === PermissionsAndroid.RESULTS.GRANTED
    setHasPermission(granted)
    if (granted) {
      readAndSync()
    } else if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      Alert.alert(
        'SMS Permission Blocked',
        'SMS access was permanently denied. Enable it in Settings → Apps → FinFlow → Permissions → SMS.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() }
        ]
      )
    }
  }

  const readAndSync = () => {
    if (syncing) return
    setSyncing(true)

    // Read last 90 days of SMS
    const minDate = Date.now() - 90 * 24 * 60 * 60 * 1000

    SmsAndroid.list(
      JSON.stringify({ box: 'inbox', minDate, maxCount: 2000 }),
      (fail: string) => {
        setSyncing(false)
        Alert.alert('Error', `Could not read SMS: ${fail}`)
      },
      async (_count: number, smsList: string) => {
        try {
          const messages: any[] = JSON.parse(smsList)
          const formatted = messages.map((sms: any) => ({
            smsId: String(sms._id),
            smsBody: String(sms.body),
            sender: String(sms.address),
            timeStamp: Number(sms.date)
          }))

          await smsAPI.sync(formatted)

          // Timeout fallback if socket never fires
          syncTimeoutRef.current = setTimeout(() => {
            setSyncing(false)
            Alert.alert('Sync Timeout', 'Taking longer than expected. Results will appear shortly.')
          }, 120_000)
        } catch (err: any) {
          setSyncing(false)
          Alert.alert('Error', err?.response?.data?.message || 'Sync failed')
        }
      }
    )
  }

  const handleSyncPress = async () => {
    if (Platform.OS !== 'android') {
      return Alert.alert('Android only', 'SMS reading is only available on Android.')
    }
    if (!hasPermission) return requestPermission()
    readAndSync()
  }

  if (hasPermission === null) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.centered}>
        <Text style={styles.icon}>{hasPermission ? '📲' : '📩'}</Text>

        <Text style={styles.title}>
          {hasPermission ? 'Bank SMS Sync' : 'Allow SMS Access'}
        </Text>

        <Text style={styles.subtitle}>
          {hasPermission
            ? 'FinFlow reads your bank SMS to detect transactions automatically. Tap sync to import.'
            : 'Allow FinFlow to read your SMS inbox to auto-import bank transactions. Nothing is stored — only the parsed transaction data.'}
        </Text>

        {hasPermission && stat.importedSmsCount > 0 && (
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stat.importedSmsCount}</Text>
            <Text style={styles.statLabel}>transactions imported</Text>
            {stat.lastSyncedAt && (
              <Text style={styles.syncTime}>
                Last sync: {new Date(stat.lastSyncedAt).toLocaleString()}
              </Text>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.button, syncing && styles.buttonBusy]}
          onPress={handleSyncPress}
          disabled={syncing}
          activeOpacity={0.8}
        >
          {syncing ? (
            <View style={styles.row}>
              <ActivityIndicator size="small" color="#000" style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Syncing…</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>
              {hasPermission ? 'Sync Transactions' : 'Grant Permission'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  icon: { fontSize: 64, marginBottom: 24 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 40 },
  statBox: { alignItems: 'center', marginBottom: 32 },
  statNumber: { fontSize: 48, fontWeight: '700', color: '#fff' },
  statLabel: { fontSize: 14, color: '#555', marginTop: 4 },
  syncTime: { fontSize: 12, color: '#444', marginTop: 8 },
  button: {
    backgroundColor: '#fff',
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 14,
    minWidth: 220,
    alignItems: 'center'
  },
  buttonBusy: { backgroundColor: '#1a1a1a', borderWidth: 1, borderColor: '#333' },
  buttonText: { color: '#000', fontWeight: '700', fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center' }
})