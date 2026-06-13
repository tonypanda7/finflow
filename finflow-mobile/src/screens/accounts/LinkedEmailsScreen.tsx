import React, { useState, useEffect, useRef } from 'react'
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Linking } from 'react-native'
import { emailAPI, api } from '../../services/api'
import { connectSocket, getSocket } from '../../services/Socket'
import * as SecureStore from 'expo-secure-store'

export default function LinkedEmailsScreen() {
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchEmails = async () => {
    try {
      setLoading(true)
      const res = await emailAPI.getAll()
      setEmails(res.data.emails || [])
    } catch (err) {
      console.error(err)
      Alert.alert('Error', 'Failed to retrieve linked emails')
    } finally {
      setLoading(false)
    }
  }

  // Handle incoming deep links (e.g. finflow://gmail-success?email=...)
  useEffect(() => {
    fetchEmails()

    // Connect socket for sync_complete events
    connectSocket().then(socket => {
      socket.on('sync_complete', ({ synced, skipped, failed }) => {
        setSyncing(false)
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current)
          syncTimeoutRef.current = null
        }

        let message = `✅ ${synced} new transaction${synced !== 1 ? 's' : ''} synced`
        if (skipped > 0) message += `\n⏭ ${skipped} skipped (duplicates or non-transaction)`
        if (failed > 0) message += `\n❌ ${failed} failed`

        Alert.alert('Sync Complete', message)
        fetchEmails() // refresh lastSyncedAt timestamps
      })
    }).catch(err => {
      console.error('Socket connection failed:', err)
    })

    const handleDeepLink = (event: { url: string }) => {
      const url = event.url
      if (url.includes('gmail-success') || url.includes('success')) {
        Alert.alert('Connected', 'Your Gmail inbox was connected successfully!')
        fetchEmails()
      } else if (url.includes('error')) {
        Alert.alert('OAuth Failed', 'Failed to authenticate Gmail account')
      }
    }

    const subscription = Linking.addEventListener('url', handleDeepLink)
    return () => {
      subscription.remove()
      const socket = getSocket()
      socket?.off('sync_complete')
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
      }
    }
  }, [])

  const handleConnectGmail = async () => {
    try {
      // 1. Fetch the stored JWT token
      const token = await SecureStore.getItemAsync('token')
      
      // 2. Append the token as a query parameter
      const connectUrl = `${api.defaults.baseURL}/api/linked-emails/gmail/connect?token=${token}`
      
      // 3. Open in mobile device default browser (Chrome/Safari)
      const supported = await Linking.canOpenURL(connectUrl)
      if (supported) {
        await Linking.openURL(connectUrl)
      } else {
        Alert.alert('Error', 'Cannot open OAuth page on this device')
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to start Gmail authentication')
    }
  }

  const handleSetPrimary = async (id: string) => {
    try {
      await emailAPI.setPrimary(id)
      Alert.alert('Success', 'Primary email set')
      fetchEmails()
    } catch (err) {
      Alert.alert('Error', 'Failed to set primary email')
    }
  }

  const handleTriggerSync = async () => {
    if (syncing) return
    try {
      setSyncing(true)
      console.log('[Frontend] Trigger Sync button clicked. Requesting backend sync...');
      await emailAPI.triggerSync()

      // Timeout fallback: if sync_complete never arrives, stop spinner after 2 minutes
      syncTimeoutRef.current = setTimeout(() => {
        setSyncing(false)
        Alert.alert('Sync Timeout', 'Sync is taking longer than expected. Results will appear when ready.')
      }, 120000)
    } catch (err: any) {
      setSyncing(false)
      const msg = err?.response?.data?.message || 'Sync failed. Please try again.'
      Alert.alert('Sync Error', msg)
    }
  }

  if (loading && emails.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.connectBtn} onPress={handleConnectGmail}>
        <Text style={styles.connectText}>✉ Connect Gmail Account</Text>
      </TouchableOpacity>

      {/* Manual Sync Button */}
      {emails.length > 0 && (
        <TouchableOpacity
          style={[styles.syncBtn, syncing && styles.syncBtnDisabled]}
          onPress={handleTriggerSync}
          disabled={syncing}
          activeOpacity={0.7}
        >
          {syncing ? (
            <View style={styles.syncBtnContent}>
              <ActivityIndicator size="small" color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.syncText}>Syncing…</Text>
            </View>
          ) : (
            <Text style={styles.syncText}>🔄 Sync Now</Text>
          )}
        </TouchableOpacity>
      )}

      <Text style={styles.sectionHeader}>Linked Accounts</Text>

      <FlatList
        data={emails}
        keyExtractor={(item: any) => item.emailAddress}
        refreshing={loading}
        onRefresh={fetchEmails}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No linked emails. Click the button above to link your Gmail account.</Text>
          </View>
        }
        renderItem={({ item }: any) => (
          <View style={styles.emailCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.emailText} onPress={() => {}}>{item.emailAddress}</Text>
              <Text style={styles.providerText}>Provider: {item.provider}</Text>
              {item.lastSyncedAt ? (
                <Text style={styles.syncTimeText}>Last Synced: {new Date(item.lastSyncedAt).toLocaleString()}</Text>
              ) : (
                <Text style={styles.syncTimeText}>Never Synced</Text>
              )}
            </View>
            <View style={styles.actions}>
              {item.isPrimary ? (
                <View style={styles.primaryBadge}>
                  <Text style={styles.badgeText}>Primary</Text>
                </View>
              ) : (
                <TouchableOpacity style={styles.setPrimaryBtn} onPress={() => handleSetPrimary(item.id)}>
                  <Text style={styles.setPrimaryText}>Set Primary</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9', padding: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  connectBtn: { backgroundColor: '#c62828', borderRadius: 10, padding: 16, alignItems: 'center', marginVertical: 12 },
  connectText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  syncBtn: {
    backgroundColor: '#1565c0',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  syncBtnDisabled: {
    backgroundColor: '#78909c',
  },
  syncBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  sectionHeader: { fontSize: 16, fontWeight: '700', marginVertical: 12, color: '#333' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { textAlign: 'center', color: '#888' },
  emailCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#eee' },
  emailText: { fontSize: 15, fontWeight: '700' },
  providerText: { fontSize: 12, color: '#666', marginTop: 4 },
  syncTimeText: { fontSize: 11, color: '#999', marginTop: 4 },
  actions: { alignItems: 'flex-end' },
  primaryBadge: { backgroundColor: '#e8f5e9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  badgeText: { color: '#2e7d32', fontWeight: '700', fontSize: 11 },
  setPrimaryBtn: { borderWidth: 1, borderColor: '#ddd', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  setPrimaryText: { fontSize: 11, fontWeight: '600' },
})