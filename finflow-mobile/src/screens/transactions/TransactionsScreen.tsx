import React, { useState, useCallback, useEffect, useRef } from 'react'
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { transactionAPI, emailAPI } from '../../services/api'
import { connectSocket, getSocket } from '../../services/Socket'
import TransactionCard from '../../components/TransactionCard'
import EmptyState from '../../components/EmptyState'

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
        fetchTransactions(1, true) // Refresh list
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
      {/* Sync Banner */}
      <View style={styles.syncContainer}>
        <TouchableOpacity
          style={[styles.syncBtn, syncing && styles.syncBtnDisabled]}
          onPress={handleSync}
          disabled={syncing}
          activeOpacity={0.7}
        >
          {syncing ? (
            <View style={styles.syncBtnContent}>
              <ActivityIndicator size="small" color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.syncText}>Syncing Transactions...</Text>
            </View>
          ) : (
            <Text style={styles.syncText}>🔄 Sync with Gmail</Text>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={(item: any) => item.id}
        refreshing={loading && page === 1}
        onRefresh={() => fetchTransactions(1, true)}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon="💸"
              title="No transactions found"
              message="Sync your emails or add transactions manually to start tracking your finances."
            />
          ) : null
        }
        renderItem={({ item }: any) => (
          <TransactionCard 
            transaction={item} 
            onDelete={handleDelete} 
          />
        )}
        ListFooterComponent={
          loading && page > 1 ? (
            <ActivityIndicator style={styles.footerLoader} size="small" color="#6366f1" />
          ) : null
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f8fafc',
  },
  syncContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  syncBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  syncBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  syncBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncText: { 
    color: '#ffffff', 
    fontSize: 15, 
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  footerLoader: { 
    padding: 16,
  },
})