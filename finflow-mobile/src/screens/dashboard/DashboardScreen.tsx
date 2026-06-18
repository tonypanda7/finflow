import React, { useState, useCallback } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { useAuth } from '../../hooks/useauth'
import { bankAPI, transactionAPI, reviewAPI } from '../../services/api'
import AmountText from '../../components/AmountText'
import TransactionCard from '../../components/TransactionCard'
import EmptyState from '../../components/EmptyState'

export default function DashboardScreen({ navigation }: any) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [totalBalance, setTotalBalance] = useState(0)
  const [recentTransactions, setRecentTransactions] = useState<any[]>([])
  const [recentIncome, setRecentIncome] = useState(0)
  const [recentExpense, setRecentExpense] = useState(0)
  const [reviewCount, setReviewCount] = useState(0)

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      const [accountsRes, transactionsRes, reviewCountRes] = await Promise.all([
        bankAPI.getAll(),
        transactionAPI.getAll(1),
        reviewAPI.getCount().catch(() => ({ data: { transactionsCount: 0 } }))
      ])

      // 1. Calculate net balance across accounts
      const accounts = accountsRes.data.acc || []
      const total = accounts.reduce((sum: number, acc: any) => sum + acc.balance, 0)
      setTotalBalance(total)

      // 2. Extract transactions and calculate income/expense summary
      const transactions = transactionsRes.data.Transaction || []
      setRecentTransactions(transactions.slice(0, 5))

      let incomeSum = 0
      let expenseSum = 0
      // Sum up income/expense from the recent transactions (page 1) to show a summary
      transactions.forEach((tx: any) => {
        if (tx.type === 'INCOME') {
          incomeSum += tx.amount
        } else if (tx.type === 'EXPENSE') {
          expenseSum += tx.amount
        }
      })
      setRecentIncome(incomeSum)
      setRecentExpense(expenseSum)

      // 3. Set review count
      setReviewCount(reviewCountRes.data.transactionsCount || 0)
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData()
    }, [])
  )

  if (loading && totalBalance === 0 && recentTransactions.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header Greeting */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.userName}>{user?.name || 'Finflow User'}</Text>
        </View>
        {reviewCount > 0 && (
          <TouchableOpacity 
            style={styles.reviewAlertBadge}
            onPress={() => navigation.navigate('Review')}
          >
            <Text style={styles.reviewAlertText}>⚠️ {reviewCount} Review</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Net Worth Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceTitle}>Net Worth</Text>
        <AmountText paise={totalBalance} style={styles.balanceAmount} />
      </View>

      {/* Income / Expense Summary Row */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, styles.incomeCard]}>
          <Text style={styles.summaryCardLabel}>Recent Income</Text>
          <AmountText paise={recentIncome} type="INCOME" style={styles.summaryCardValue} />
        </View>
        <View style={[styles.summaryCard, styles.expenseCard]}>
          <Text style={styles.summaryCardLabel}>Recent Expense</Text>
          <AmountText paise={recentExpense} type="EXPENSE" style={styles.summaryCardValue} />
        </View>
      </View>

      {/* Quick Actions Grid */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => navigation.navigate('AddTransaction')}
        >
          <Text style={styles.actionBtnIcon}>➕</Text>
          <Text style={styles.actionBtnText}>Add Expense</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => navigation.navigate('Transactions')}
        >
          <Text style={styles.actionBtnIcon}>🔄</Text>
          <Text style={styles.actionBtnText}>Sync Inbox</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionBtn, reviewCount > 0 && styles.actionBtnAlert]} 
          onPress={() => navigation.navigate('Review')}
        >
          <Text style={styles.actionBtnIcon}>🧠</Text>
          <Text style={styles.actionBtnText}>AI Review</Text>
          {reviewCount > 0 && (
            <View style={styles.actionBadgeCount}>
              <Text style={styles.actionBadgeCountText}>{reviewCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Recent Activity Section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
          <Text style={styles.seeAllText}>See All</Text>
        </TouchableOpacity>
      </View>

      {recentTransactions.length === 0 ? (
        <EmptyState
          icon="✨"
          title="No transactions yet"
          message="Transactions synced from Gmail or added manually will appear here."
        />
      ) : (
        recentTransactions.map((tx: any) => (
          <TransactionCard
            key={tx.id}
            transaction={tx}
          />
        ))
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginVertical: 16,
  },
  greeting: { 
    fontSize: 14, 
    color: '#64748b',
    fontWeight: '500',
  },
  userName: { 
    fontSize: 22, 
    fontWeight: '700',
    color: '#0f172a',
  },
  reviewAlertBadge: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  reviewAlertText: {
    color: '#b45309',
    fontSize: 12,
    fontWeight: '600',
  },
  balanceCard: { 
    backgroundColor: '#0f172a', 
    borderRadius: 16, 
    padding: 24, 
    marginBottom: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  balanceTitle: { 
    color: '#94a3b8', 
    fontSize: 12, 
    fontWeight: '600',
    textTransform: 'uppercase', 
    letterSpacing: 1,
    marginBottom: 6,
  },
  balanceAmount: { 
    color: '#ffffff', 
    fontSize: 32, 
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  incomeCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  expenseCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  summaryCardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  summaryCardValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  sectionTitle: { 
    fontSize: 16, 
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionsGrid: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    gap: 10, 
    marginBottom: 24,
  },
  actionBtn: { 
    flex: 1, 
    backgroundColor: '#ffffff', 
    paddingVertical: 14, 
    paddingHorizontal: 8,
    borderRadius: 12, 
    alignItems: 'center', 
    borderWidth: 1, 
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  actionBtnAlert: {
    borderColor: '#fde68a',
    backgroundColor: '#fffdf5',
  },
  actionBtnIcon: {
    fontSize: 20,
    marginBottom: 6,
  },
  actionBtnText: { 
    fontWeight: '600', 
    fontSize: 12,
    color: '#334155',
  },
  actionBadgeCount: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  actionBadgeCountText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  sectionHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 12,
  },
  seeAllText: { 
    color: '#6366f1', 
    fontWeight: '600',
    fontSize: 14,
  },
})