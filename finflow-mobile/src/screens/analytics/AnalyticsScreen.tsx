import React, { useState, useCallback } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts'
import { analyticsAPI } from '../../services/api'
import AmountText from '../../components/AmountText'

type Period = 'daily' | 'monthly'

export default function AnalyticsScreen() {
  const [period,     setPeriod]     = useState<Period>('daily')
  const [loading,    setLoading]    = useState(true)
  const [summary,    setSummary]    = useState<any>(null)
  const [daily,      setDaily]      = useState<any[]>([])
  const [monthly,    setMonthly]    = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])

  const loadData = async () => {
    try {
      setLoading(true)
      const [sumRes, dayRes, monRes, catRes] = await Promise.all([
        analyticsAPI.summary(),
        analyticsAPI.daily(),
        analyticsAPI.monthly(),
        analyticsAPI.categories()
      ])
      setSummary(sumRes.data.data)
      setDaily(dayRes.data.data || [])
      setMonthly(monRes.data.data || [])
      setCategories(catRes.data.data || [])
    } catch (err) {
      console.error('Analytics load error:', err)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(useCallback(() => { loadData() }, []))

  // Format for bar chart — take last 14 days for readability
  const barData = daily.slice(-14).map(d => ({
    value:       d.expense / 100,
    label:       d.date ? d.date.slice(8) : (d.label || String(d.day || '')),    // day number only
    frontColor:  '#6366f1',
  }))

  // Format for line chart
  const lineData = monthly.map(m => ({
    value: m.expense / 100,
    label: m.month.slice(5)          // "05" month only
  }))

  // Format for pie chart
  const PIE_COLORS = ['#6366f1','#f59e0b','#10b981','#ef4444','#3b82f6','#8b5cf6','#ec4899','#14b8a6','#f97316']
  const pieData = categories.slice(0, 6).map((c, i) => ({
    value:    c.percentage,
    color:    PIE_COLORS[i % PIE_COLORS.length],
    text:     `${c.percentage}%`,
    label:    c.category
  }))

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Summary cards */}
      {summary && (
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>This month</Text>
            <AmountText paise={summary.thisMonth.expense} type="EXPENSE" style={styles.summaryValue} />
            <Text style={[
              styles.changeText,
              summary.expenseChange > 0 ? styles.changeUp : styles.changeDown
            ]}>
              {summary.expenseChange > 0 ? '↑' : '↓'} {Math.abs(summary.expenseChange)}% vs last month
            </Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Avg daily spend</Text>
            <AmountText paise={summary.avgDailySpend} style={styles.summaryValue} />
          </View>
        </View>
      )}

      {/* Period toggle */}
      <View style={styles.toggle}>
        {(['daily','monthly'] as Period[]).map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.toggleBtn, period === p && styles.toggleBtnActive]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.toggleText, period === p && styles.toggleTextActive]}>
              {p === 'daily' ? 'Daily (14d)' : 'Monthly (12m)'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bar / Line chart */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {period === 'daily' ? 'Daily Spending' : 'Monthly Spending'}
        </Text>
        {period === 'daily' ? (
          barData.length > 0 ? (
            <BarChart
              data={barData}
              width={280}
              height={180}
              barWidth={12}
              spacing={6}
              roundedTop
              hideRules
              xAxisThickness={0}
              yAxisThickness={0}
              yAxisTextStyle={{ fontSize: 10, color: '#94a3b8' }}
              xAxisLabelTextStyle={{ fontSize: 9, color: '#94a3b8' }}
              noOfSections={4}
            />
          ) : (
            <Text style={styles.emptyText}>No daily data available</Text>
          )
        ) : (
          lineData.length > 0 ? (
            <LineChart
              data={lineData}
              width={280}
              height={180}
              color="#6366f1"
              thickness={3}
              hideRules
              xAxisThickness={0}
              yAxisThickness={0}
              yAxisTextStyle={{ fontSize: 10, color: '#94a3b8' }}
              xAxisLabelTextStyle={{ fontSize: 9, color: '#94a3b8' }}
              noOfSections={4}
            />
          ) : (
            <Text style={styles.emptyText}>No monthly data available</Text>
          )
        )}
      </View>

      {/* Category breakdown */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Categories (Expense)</Text>
        {pieData.length > 0 ? (
          <View style={styles.pieRow}>
            <PieChart
              data={pieData}
              radius={65}
              innerRadius={35}
              innerCircleColor="#ffffff"
            />
            <View style={styles.legendContainer}>
              {categories.slice(0, 5).map((c, i) => (
                <View key={c.category} style={styles.legendRow}>
                  <View style={[styles.legendColor, { backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }]} />
                  <Text style={styles.legendLabel} numberOfLines={1}>
                    {c.category} ({c.percentage}%)
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <Text style={styles.emptyText}>No category distribution available</Text>
        )}
      </View>

    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  summaryRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  summaryCard: { flex: 1, backgroundColor: '#ffffff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  summaryLabel: { fontSize: 12, color: '#64748b', fontWeight: '600', textTransform: 'uppercase', marginBottom: 6 },
  summaryValue: { fontSize: 20, fontWeight: '700' },
  changeText: { fontSize: 11, fontWeight: '600', marginTop: 4 },
  changeUp: { color: '#dc2626' },
  changeDown: { color: '#16a34a' },
  toggle: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 10, padding: 4, marginBottom: 20 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  toggleBtnActive: { backgroundColor: '#ffffff' },
  toggleText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  toggleTextActive: { color: '#0f172a' },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 20 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 16 },
  emptyText: { textAlign: 'center', color: '#94a3b8', fontSize: 14, marginVertical: 30 },
  pieRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 12 },
  legendContainer: { flex: 1, gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendColor: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 12, fontWeight: '500', color: '#475569' },
})
