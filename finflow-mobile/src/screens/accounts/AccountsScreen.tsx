import React, { useState, useCallback } from 'react'
import { View, Text, FlatList, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { bankAPI } from '../../services/api'

export default function AccountsScreen() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchAccounts = async () => {
    try {
      setLoading(true)
      const res = await bankAPI.getALL()
      setAccounts(res.data.acc || [])
    } catch (error) {
      Alert.alert('Error', 'Failed to retrieve accounts')
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchAccounts()
    }, [])
  )

  const handleDeleteAccount = (id: string, bankName: string) => {
    Alert.alert(
      'Delete Account',
      `Are you sure you want to remove ${bankName}? This will fail if there are active transactions associated with it.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await bankAPI.delete(id)
              Alert.alert('Success', 'Account deleted')
              fetchAccounts()
            } catch (err: any) {
              const msg = err.response?.data?.message || 'Could not delete account. Make sure it has no transactions.'
              Alert.alert('Error', msg)
            }
          }
        }
      ]
    )
  }

  if (loading && accounts.length === 0) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={accounts}
        keyExtractor={(item: any) => item.id}
        refreshing={loading}
        onRefresh={fetchAccounts}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No accounts connected. Link your Gmail inbox to auto-sync transactions and accounts.</Text>
          </View>
        }
        renderItem={({ item }: any) => (
          <View style={[styles.card, { borderLeftColor: item.color || '#000' }]}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.bankName}>{item.bankName}</Text>
                <Text style={styles.accountType}>{item.accountType} • ****{item.accountNumber.slice(-4)}</Text>
              </View>
              <TouchableOpacity 
                style={styles.deleteBtn} 
                onPress={() => handleDeleteAccount(item.id, item.bankName)}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.cardFooter}>
              <Text style={styles.balanceLabel}>Balance</Text>
              <Text style={styles.balance}>₹{(item.balance / 100).toFixed(2)}</Text>
            </View>
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9', padding: 16 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { padding: 40, alignItems: 'center', marginTop: 40 },
  emptyText: { textAlign: 'center', color: '#888', lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderLeftWidth: 6, borderWidth: 1, borderColor: '#eee' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bankName: { fontSize: 18, fontWeight: '700' },
  accountType: { fontSize: 12, color: '#666', marginTop: 4 },
  deleteBtn: { padding: 6, backgroundColor: '#ffebee', borderRadius: 6 },
  deleteText: { color: '#c62828', fontSize: 12, fontWeight: '600' },
  cardFooter: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { fontSize: 13, color: '#888' },
  balance: { fontSize: 20, fontWeight: '700' }
})