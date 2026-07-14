import React, { useState, useCallback, useEffect, useRef } from 'react'
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { RefreshCw, Plus } from 'lucide-react-native'
import { transactionAPI } from '../../services/api'
import { connectSocket, getSocket } from '../../services/Socket'
import { useTheme } from '../../theme/ThemeContext'
import { fonts, RED } from '../../theme/color'
import TransactionCard from '../../components/TransactionCard'
import EmptyState from '../../components/EmptyState'

export default function TransactionsScreen({ navigation }: any) {
  const { colors } = useTheme()
  const [transactions, setTransactions] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    connectSocket().then(socket => {
      socket.on('new_transaction', ({ transaction }: any) => {
        setTransactions(prev => {
          const exists = prev.some(t => t.id === transaction.id)
          if (exists) return prev
          return [transaction, ...prev]
        })
      })

      socket.on('sync_complete', ({ synced, skipped, failed }: any) => {
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current)
          syncTimeoutRef.current = null
        }
        let message = `✅ ${synced} new transaction${synced !== 1 ? 's' : ''} synced`
        if (skipped > 0) message += `\n⏭ ${skipped} skipped`
        if (failed > 0) message += `\n❌ ${failed} failed`
        Alert.alert('Sync Complete', message)
        fetchTransactions(1, true)
      })
    }).catch(err => console.error('Socket connection failed:', err))

    return () => {
      const socket = getSocket()
      socket?.off('new_transaction')
      socket?.off('sync_complete')
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current)
    }
  }, [])

  const fetchTransactions = async (pageNum: number, clear = false) => {
    if (loading) return
    try {
      setLoading(true)
      const res = await transactionAPI.getAll(pageNum)
      const newTxs = res.data.Transaction || []
      if (clear) {
        setTransactions(newTxs)
      } else {
        setTransactions((prev) => [...prev, ...newTxs])
      }
      setHasMore(newTxs.length >= 20)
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
    Alert.alert('Delete Transaction', 'Are you sure you want to delete this transaction record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await transactionAPI.delete(id)
            fetchTransactions(1, true)
          } catch (err) {
            Alert.alert('Error', 'Failed to delete transaction')
          }
        },
      },
    ])
  }

  const loadMore = () => {
    if (hasMore && !loading) fetchTransactions(page + 1)
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <FlatList
        data={transactions}
        keyExtractor={(item: any) => item.id}
        refreshing={loading && page === 1}
        onRefresh={() => fetchTransactions(1, true)}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.display, { color: colors.foreground, fontFamily: fonts.display }]}>Transactions</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[styles.pillBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => navigation.navigate('AddTransaction')}
                activeOpacity={0.8}
              >
                <Plus size={14} color={colors.mutedForeground} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.pillBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => navigation.navigate('SmsSync')}
                activeOpacity={0.8}
              >
                <RefreshCw size={13} color={colors.mutedForeground} />
                <Text style={[styles.pillText, { color: colors.mutedForeground, fontFamily: fonts.body }]}>Sync SMS</Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon="💸"
              title="No transactions found"
              message="Configure SMS Sync or add transactions manually to start tracking your finances."
            />
          ) : null
        }
        renderItem={({ item }: any) => (
          <TransactionCard transaction={item} onDelete={handleDelete} />
        )}
        ListFooterComponent={
          loading && page > 1 ? <ActivityIndicator style={styles.footerLoader} size="small" color={RED} /> : null
        }
      />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 100 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  display: { fontSize: 30 },
  pillBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  pillText: { fontSize: 12, marginLeft: 4 },
  footerLoader: { padding: 16 },
})