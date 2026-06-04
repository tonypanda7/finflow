import React, { useState, useCallback } from 'react'
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { transactionAPI } from '../../services/api'

export default function TransactionsScreen() {
const [transactions, setTransactions] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)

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
  footerLoader: { padding: 12 }
})