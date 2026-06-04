import React, { useState, useCallback } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { useAuth } from '../../hooks/useauth'
import { bankAPI, transactionAPI } from '../../services/api'

export default function DashboardScreen({ navigation }: any) {
  const { user, signOut } = useAuth()
  const [loading, setLoading] = useState(true)
  const [totalBalance, setTotalBalance] = useState(0)
  const [recentTransactions, setRecentTransactions] = useState([])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // Run both API requests in parallel for better performance
      const [accountsRes, transactionsRes] = await Promise.all([
        bankAPI.getALL(),
        transactionAPI.getAll(1)
      ])

      // 1. Calculate net balance across accounts
      const accounts = accountsRes.data.acc || []
      const total = accounts.reduce((sum: number, acc: any) => sum + acc.balance, 0)
      setTotalBalance(total)

      // 2. Extract top 5 transactions
      const transactions = transactionsRes.data.Transaction || []
      setRecentTransactions(transactions.slice(0, 5))
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Refetches data whenever the user navigates back to this screen
  useFocusEffect(
    useCallback(() => {
      fetchDashboardData()
    }, [])
  )

  if (loading && totalBalance === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello,</Text>
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
        </View>
        <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Net Worth Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceTitle}>Net Worth</Text>
        <Text style={styles.balanceAmount}>₹{(totalBalance / 100).toFixed(2)}</Text>
      </View>

      {/* Quick Action Navigation Grid */}
      <View style={styles.actionsGrid}>
        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => navigation.navigate('AddTransaction')}
        >
          <Text style={styles.actionBtnText}>+ Add Expense</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => navigation.navigate('LinkedEmails')}
        >
          <Text style={styles.actionBtnText}>✉ Linked Emails</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
          <Text style={styles.seeAllText}>See All</Text>
        </TouchableOpacity>
      </View>

      {recentTransactions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No recent transactions.</Text>
        </View>
      ) : (
        recentTransactions.map((tx: any) => (
          <View key={tx.id} style={styles.txRow}>
            <View>
              <Text style={styles.txDesc}>{tx.description}</Text>
              <Text style={styles.txMeta}>
                {tx.bankAccount?.bankName} • {new Date(tx.dateTime).toLocaleDateString()}
              </Text>
            </View>
            <Text style={[
              styles.txAmount,
              { color: tx.type === 'INCOME' ? '#2e7d32' : '#000' }
            ]}>
              {tx.type === 'INCOME' ? '+' : '-'} ₹{(tx.amount / 100).toFixed(2)}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9', padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16 },
  greeting: { fontSize: 16, color: '#666' },
  userName: { fontSize: 22, fontWeight: '700' },
  signOutBtn: { padding: 8, backgroundColor: '#ffebee', borderRadius: 8 },
  signOutText: { color: '#c62828', fontWeight: '600' },
  balanceCard: { backgroundColor: '#000', borderRadius: 16, padding: 24, marginVertical: 12 },
  balanceTitle: { color: '#bbb', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 },
  balanceAmount: { color: '#fff', fontSize: 32, fontWeight: '700', marginTop: 8 },
  actionsGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginVertical: 12 },
  actionBtn: { flex: 1, backgroundColor: '#fff', padding: 16, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#eee' },
  actionBtnText: { fontWeight: '600', fontSize: 15 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  seeAllText: { color: '#0066cc', fontWeight: '600' },
  emptyContainer: { padding: 32, alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee' },
  emptyText: { color: '#888' },
  txRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#eee' },
  txDesc: { fontSize: 16, fontWeight: '600' },
  txMeta: { fontSize: 12, color: '#888', marginTop: 4 },
  txAmount: { fontSize: 16, fontWeight: '700' }
})