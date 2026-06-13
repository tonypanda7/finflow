import React, { useState, useCallback, useEffect, useRef } from 'react'
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { transactionAPI } from '../../services/api'
import { connectSocket, getSocket } from '../../services/Socket'
import { emailAPI } from '../../services/api'

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // Connect socket and listen for real-time events
    connectSocket().then(socket => {
      // New transaction arrived from sync
      socket.on('new_transaction', ({ transaction }) => {
        setTransactions(prev => {
          const exists = prev.some(t => t.id === transaction.id)
          if (exists) return prev
          return [transaction, ...prev]
        })
      })

      // Sync finished
      socket.on('sync_complete', ({ synced, skipped, failed }) => {
        setSyncing(false)
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current)
          syncTimeoutRef.current = null
        }

        let message = `✅ ${synced} new transaction${synced !== 1 ? 's' : ''} synced`
        if (skipped > 0) message += `\n⏭ ${skipped} skipped`
        if (failed > 0) message += `\n❌ ${failed} failed`
        Alert.alert('Sync Complete', message)
      })
    }).catch(err => {
      console.error('Socket connection failed:', err)
    })

    // Cleanup on unmount
    return () => {
      const socket = getSocket()
      socket?.off('new_transaction')
      socket?.off('sync_complete')
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
      }
    }
  }, [])

  const handleSync = async () => {
    if (syncing) return
    try {
      setSyncing(true)
      await emailAPI.triggerSync()

      // Timeout fallback: if sync_complete never arrives, stop spinner after 2 minutes
      syncTimeoutRef.current = setTimeout(() => {
        setSyncing(false)
        Alert.alert('Sync Timeout', 'Sync is taking longer than expected. Results will appear when ready.')
      }, 120000)
    } catch (err: any) {
      setSyncing(false)
      const msg = err?.response?.data?.message || 'Failed to start sync. Please try again.'
      Alert.alert('Sync Error', msg)
    }
  }

  const fetchTransactions = async (pageNum: number, clear = false) => {
    if (loading) return
    try {
      setLoading(true)
      const res = await transactionAPI.getAll(pageNum)
      const newTxs = res.data.Transaction || []

      if (clear) {
        setTransactions(newTxs)
        setHasMore(newTxs.length >= 20)
      } else {
        setTransactions((prev) => [...prev, ...newTxs])
        setHasMore(newTxs.length >= 20)
      }
      setPage(pageNum)
    } catch (err) {
      console.error('Error fetching transactions:', err)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchTransactions(1, true)
    }, [])
  )

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await transactionAPI.delete(id)
              Alert.alert('Success', 'Transaction deleted')
              fetchTransactions(1, true) // reload
            } catch (err) {
              Alert.alert('Error', 'Failed to delete transaction')
            }
          }
        }
      ]
    )
  }

  const loadMore = () => {
    if (hasMore && !loading) {
      fetchTransactions(page + 1)
    }
  }

  return (
    <View style={styles.container}>
      {/* Sync Button */}
      <TouchableOpacity
        style={[styles.syncBtn, syncing && styles.syncBtnDisabled]}
        onPress={handleSync}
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

      <FlatList
        data={transactions}
        keyExtractor={(item: any) => item.id}
        refreshing={loading && page === 1}
        onRefresh={() => fetchTransactions(1, true)}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No transactions found.</Text>
            </View>
          ):null
        }
        renderItem={({ item }: any) => (
          <View style={styles.row}>
            <View style={styles.left}>
              <Text style={styles.description}>{item.description}</Text>
              <Text style={styles.meta}>
                {item.bankAccount?.bankName} • {new Date(item.dateTime).toLocaleDateString()}
              </Text>
              <View style={styles.badges}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.badgeText}>{item.category}</Text>
                </View>
                {item.categorySource === 'AI' && (
                  <View style={[styles.categoryBadge, { backgroundColor: '#e3f2fd' }]}>
                    <Text style={[styles.badgeText, { color: '#1565c0' }]}>🤖 AI</Text>
                  </View>
                )}
              </View>
              {item.note ? <Text style={styles.note}>Note: {item.note}</Text> : null}
            </View>
            <View style={styles.right}>
              <Text style={[
                styles.amount,
                { color: item.type === 'INCOME' ? '#2e7d32' : '#000' }
              ]}>
                {item.type === 'INCOME' ? '+' : '-'} ₹{(item.amount / 100).toFixed(2)}
              </Text>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListFooterComponent={
          loading && page > 1 ? (
            <ActivityIndicator style={styles.footerLoader} size="small" color="#000" />
          ) : null
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9', padding: 16 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#888' },
  row: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#eee' },
  left: { flex: 1, paddingRight: 8 },
  right: { alignItems: 'flex-end', justifyContent: 'space-between' },
  description: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 12, color: '#888', marginTop: 4 },
  note: { fontSize: 12, color: '#555', fontStyle: 'italic', marginTop: 6 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 6 },
  categoryBadge: { backgroundColor: '#f0f0f0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '600', color: '#555' },
  amount: { fontSize: 16, fontWeight: '700' },
  deleteBtn: { marginTop: 12, padding: 6, backgroundColor: '#ffebee', borderRadius: 6 },
  deleteText: { color: '#c62828', fontSize: 11, fontWeight: '600' },
  footerLoader: { padding: 12 },
  syncBtn: {
    backgroundColor: '#1565c0',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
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
})