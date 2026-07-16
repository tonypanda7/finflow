import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts'
import { analyticsAPI } from '../../services/api'
import AmountText from '../../components/AmountText'

type Period = 'daily' | 'weekly' | 'monthly'

const INCOME_COLOR = '#10b981'
const EXPENSE_COLOR = '#6366f1'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

// "1234" -> "₹1.2K", "850" -> "₹850"
const formatAmount = (v: number): string => {
  if (v >= 100000) return `₹${(v / 100000).toFixed(v % 100000 === 0 ? 0 : 1)}L`
  if (v >= 1000) return `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K`
  return `₹${Math.round(v)}`
}

// Builds a top-to-bottom array of Y-axis tick labels matching gifted-charts' convention
// (index 0 = top of the axis).
const buildYAxisLabels = (maxValue: number, sections: number): string[] => {
  const safeMax = maxValue > 0 ? maxValue : 100
  return Array.from({ length: sections + 1 }, (_, i) => {
    const val = safeMax - (safeMax / sections) * i
    return formatAmount(val)
  })
}

export default function AnalyticsScreen() {
  const [period,     setPeriod]     = useState<Period>('daily')
  const [loading,    setLoading]    = useState(true)
  const [summary,    setSummary]    = useState<any>(null)
  const [daily,      setDaily]      = useState<any[]>([])
  const [weekly,     setWeekly]     = useState<any[]>([])
  const [monthly,    setMonthly]    = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [selectedSlice, setSelectedSlice] = useState<{ label: string; value: number } | null>(null)
  const [selectedPoint, setSelectedPoint] = useState<any>(null)

  useEffect(() => {
    setSelectedPoint(null)
  }, [period])

  // Which month the daily chart + category breakdown are showing — independent of
  // "today", so the user can page back to any past month (June, etc).
  const now = new Date()
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1) // 1-12
  const isCurrentMonth = selectedYear === now.getFullYear() && selectedMonth === now.getMonth() + 1

  const goPrevMonth = () => {
    if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear(y => y - 1) }
    else setSelectedMonth(m => m - 1)
  }
  const goNextMonth = () => {
    if (isCurrentMonth) return   // can't page into the future
    if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear(y => y + 1) }
    else setSelectedMonth(m => m + 1)
  }

  const loadData = async (year: number, month: number) => {
    try {
      setLoading(true)
      const monthStr = `${year}-${String(month).padStart(2, '0')}`
      const now = new Date()
      const localDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const [sumRes, dayRes, weekRes, monRes, catRes] = await Promise.all([
        analyticsAPI.summary(),
        analyticsAPI.daily(year, month, localDateStr),
        analyticsAPI.weekly(year, month),
        analyticsAPI.monthly(),
        analyticsAPI.categories(monthStr)
      ])
      setSummary(sumRes.data.data)
      setDaily(dayRes.data.data || [])
      setWeekly(weekRes.data.data || [])
      setMonthly(monRes.data.data || [])
      setCategories(catRes.data.data || [])
    } catch (err) {
      console.error('Analytics load error:', err)
    } finally {
      setLoading(false)
    }
  }

  // Refetch whenever the screen regains focus OR the selected month changes.
  useFocusEffect(useCallback(() => { loadData(selectedYear, selectedMonth) }, [selectedYear, selectedMonth]))

  const formatDayLabel = (dateStr?: string): string => {
    if (!dateStr) return ''
    const parts = dateStr.split('-')
    if (parts.length !== 3) return ''
    const year = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10) - 1
    const day = parseInt(parts[2], 10)
    const d = new Date(year, month, day)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) // "Jun 15"
  }

  // --- Bar chart data: grouped income/expense pairs, last 7 days ---
  const barData = daily.flatMap((d, i) => {
    let fullDate = '';
    if (d.date) {
      const parts = d.date.split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const dObj = new Date(year, month, day);
        fullDate = isNaN(dObj.getTime()) ? '' : dObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      }
    }
    return [
      {
        value: (d.income ?? 0) / 100,
        label: formatDayLabel(d.date),
        frontColor: INCOME_COLOR,
        gradientColor: '#6ee7b7',
        spacing: 2,             // tight spacing within the income/expense pair
        labelWidth: 32,
        fullDate,
      },
      {
        value: (d.expense ?? 0) / 100,
        frontColor: EXPENSE_COLOR,
        gradientColor: '#a5b4fc',
        spacing: 8,             // narrower gap
        fullDate,
      },
    ];
  })
  const maxBarValue = Math.max(...barData.map(b => b.value), 100)

  // --- Bar chart data for weekly: grouped income/expense pairs ---
  const weeklyBarData = weekly.flatMap((w, i) => ([
    {
      value: (w.income ?? 0) / 100,
      label: w.label ? w.label.split(' ')[0] + ' ' + w.label.split(' ')[1] : '', // E.g., "Wk 1"
      frontColor: INCOME_COLOR,
      gradientColor: '#6ee7b7',
      spacing: 2,
      labelWidth: 35,
      fullLabel: w.label,
    },
    {
      value: (w.expense ?? 0) / 100,
      frontColor: EXPENSE_COLOR,
      gradientColor: '#a5b4fc',
      spacing: 12,
      fullLabel: w.label,
    },
  ]))
  const maxWeeklyBarValue = Math.max(...weeklyBarData.map(b => b.value), 100)

  // --- Line chart data: dual series (income + expense), monthly ---
  const incomeLineData = monthly.map((m, i) => ({
    value: (m.income ?? 0) / 100,
    label: m.label || (m.month ? m.month.slice(5) : ''),
    dataPointText: formatAmount((m.income ?? 0) / 100),
    index: i,
  }))
  const expenseLineData = monthly.map((m, i) => ({
    value: (m.expense ?? 0) / 100,
    dataPointText: formatAmount((m.expense ?? 0) / 100),
    index: i,
  }))
  const maxLineValue = Math.max(
    ...incomeLineData.map(d => d.value),
    ...expenseLineData.map(d => d.value),
    100
  )
  const monthlySpacing = incomeLineData.length > 1 ? (250 - 40) / (incomeLineData.length - 1) : 40

  // --- Pie chart data ---
  const PIE_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']
  const pieData = categories.slice(0, 6).map((c, i) => ({
    value: c.percentage,
    color: PIE_COLORS[i % PIE_COLORS.length],
    text: `${c.percentage}%`,
    label: c.category,
  }))

  const memoizedChart = useMemo(() => (
    <LineChart
      data={incomeLineData}
      data2={expenseLineData}
      width={250}
      height={180}
      curved
      areaChart
      color1={INCOME_COLOR}
      color2={EXPENSE_COLOR}
      startFillColor1={INCOME_COLOR}
      startFillColor2={EXPENSE_COLOR}
      startOpacity={0.25}
      endOpacity={0.02}
      thickness={2.5}
      dataPointsRadius={4}
      dataPointsColor1={INCOME_COLOR}
      dataPointsColor2={EXPENSE_COLOR}
      hideRules
      xAxisThickness={1}
      xAxisColor="#e2e8f0"
      yAxisThickness={0}
      hideYAxisText
      noOfSections={4}
      maxValue={maxLineValue * 1.1}
      xAxisLabelTextStyle={{ fontSize: 9, color: '#94a3b8' }}
      isAnimated
      initialSpacing={20}
      endSpacing={20}
      spacing={monthlySpacing}
      pointerConfig={{
        pointerStripHeight: 160,
        pointerStripColor: '#cbd5e1',
        pointerStripWidth: 1,
        pointerColor: '#0f172a',
        radius: 5,
        showPointerStrip: true,
        activatePointersOnLongPress: false,
        autoAdjustPointerLabelPosition: false,
        pointerLabelComponent: () => null,
        resetPointerIndexOnRelease: true,
      }}
      getPointerProps={(pointerProps: any) => {
        const idx = pointerProps.pointerIndex
        if (idx !== undefined && idx !== -1) {
          const pt = monthly[idx]
          if (pt) {
            setSelectedPoint(pt)
          }
        } else {
          setSelectedPoint(null)
        }
      }}
    />
  ), [incomeLineData, expenseLineData, monthlySpacing, maxLineValue, monthly])

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    )
  }

  const thisMonth = summary?.thisMonth
  const net = thisMonth ? thisMonth.income - thisMonth.expense : 0

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Summary cards */}
      {summary && (
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Income</Text>
            <AmountText paise={thisMonth.income} type="INCOME" style={styles.summaryValue} />
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Expense</Text>
            <AmountText paise={thisMonth.expense} type="EXPENSE" style={styles.summaryValue} />
            <Text style={[styles.changeText, summary.expenseChange > 0 ? styles.changeUp : styles.changeDown]}>
              {summary.expenseChange > 0 ? '↑' : '↓'} {Math.abs(summary.expenseChange)}% vs last month
            </Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Net</Text>
            <Text style={[styles.summaryValue, { color: net >= 0 ? INCOME_COLOR : EXPENSE_COLOR }]}>
              {net >= 0 ? '+' : '−'}{formatAmount(Math.abs(net) / 100)}
            </Text>
          </View>
        </View>
      )}

      {/* Period toggle */}
      <View style={styles.toggle}>
        {(['daily', 'weekly', 'monthly'] as Period[]).map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.toggleBtn, period === p && styles.toggleBtnActive]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.toggleText, period === p && styles.toggleTextActive]}>
              {p === 'daily' ? 'Daily' : p === 'weekly' ? 'Weekly' : 'Monthly (6m)'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Month navigation — relevant to daily (for categories) and weekly */}
      {(period === 'daily' || period === 'weekly') && (
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={goPrevMonth} style={styles.monthNavBtn}>
            <Text style={styles.monthNavArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.monthNavLabel}>{MONTH_NAMES[selectedMonth - 1]} {selectedYear}</Text>
          <TouchableOpacity onPress={goNextMonth} disabled={isCurrentMonth} style={styles.monthNavBtn}>
            <Text style={[styles.monthNavArrow, isCurrentMonth && styles.monthNavArrowDisabled]}>›</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bar / Line chart */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>
            {period === 'daily' ? 'Daily Income vs Expense' : period === 'weekly' ? 'Weekly Income vs Expense' : 'Monthly Income vs Expense'}
          </Text>
          <View style={styles.legendRowInline}>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: INCOME_COLOR }]} />
              <Text style={styles.legendLabelSmall}>Income</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: EXPENSE_COLOR }]} />
              <Text style={styles.legendLabelSmall}>Expense</Text>
            </View>
          </View>
        </View>

        {period === 'daily' ? (
          barData.length > 0 ? (
            <View style={styles.chartRow}>
              <View style={styles.yAxisLabels}>
                {buildYAxisLabels(maxBarValue, 4).map((label, i) => (
                  <Text key={i} style={styles.axisTickText}>{label}</Text>
                ))}
              </View>
              <BarChart
                data={barData}
                width={250}
                height={180}
                barWidth={10}
                roundedTop
                hideRules
                showGradient
                xAxisThickness={1}
                xAxisColor="#e2e8f0"
                yAxisThickness={0}
                hideYAxisText
                noOfSections={4}
                maxValue={maxBarValue * 1.1}
                xAxisLabelTextStyle={{ fontSize: 8, color: '#94a3b8' }}
                isAnimated
                focusBarOnPress
                activeOpacity={0.7}
                renderTooltip={(item: any) => (
                  <View style={styles.tooltip}>
                    {item.fullDate ? <Text style={styles.tooltipDateText}>{item.fullDate}</Text> : null}
                    <Text style={styles.tooltipText}>{formatAmount(item.value)}</Text>
                  </View>
                )}
              />
            </View>
          ) : (
            <Text style={styles.emptyText}>No daily data available</Text>
          )
        ) : period === 'weekly' ? (
          weeklyBarData.length > 0 ? (
            <View style={styles.chartRow}>
              <View style={styles.yAxisLabels}>
                {buildYAxisLabels(maxWeeklyBarValue, 4).map((label, i) => (
                  <Text key={i} style={styles.axisTickText}>{label}</Text>
                ))}
              </View>
              <BarChart
                data={weeklyBarData}
                width={250}
                height={180}
                barWidth={12}
                roundedTop
                hideRules
                showGradient
                xAxisThickness={1}
                xAxisColor="#e2e8f0"
                yAxisThickness={0}
                hideYAxisText
                noOfSections={4}
                maxValue={maxWeeklyBarValue * 1.1}
                xAxisLabelTextStyle={{ fontSize: 9, color: '#94a3b8' }}
                isAnimated
                focusBarOnPress
                activeOpacity={0.7}
                renderTooltip={(item: any) => (
                  <View style={styles.tooltip}>
                    <Text style={styles.tooltipText}>{item.fullLabel}</Text>
                    <Text style={styles.tooltipText}>{formatAmount(item.value)}</Text>
                  </View>
                )}
              />
            </View>
          ) : (
            <Text style={styles.emptyText}>No weekly data available</Text>
          )
        ) : (
          incomeLineData.length > 0 ? (
            <View style={styles.chartRow}>
              <View style={styles.yAxisLabels}>
                {buildYAxisLabels(maxLineValue, 4).map((label, i) => (
                  <Text key={i} style={styles.axisTickText}>{label}</Text>
                ))}
              </View>
              <View style={{ position: 'relative', width: 250 }}>
                {memoizedChart}

                {/* Absolutely Centered Overlay Tooltip */}
                {(() => {
                  const activePoint = selectedPoint
                  if (!activePoint) return null
                  const month = activePoint.label || (activePoint.month ? activePoint.month.slice(5) : '')
                  return (
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        top: 65, // vertical center of 180px canvas minus half of tooltip height (25px)
                        left: 0,
                        right: 0,
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10,
                      }}
                    >
                      <View
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 6,
                          backgroundColor: '#1a1a2e',
                          borderWidth: 1,
                          borderColor: '#cbd5e160',
                          alignItems: 'center',
                          justifyContent: 'center',
                          alignSelf: 'center', // shrink to fit text precisely
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.3,
                          shadowRadius: 3,
                          elevation: 5,
                        }}
                      >
                        <Text style={[styles.pointerLabelTitle, { marginBottom: 2, textAlign: 'center' }]}>{month}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={[styles.pointerLabelLine, { color: INCOME_COLOR }]}>
                            ↑{formatAmount((activePoint.income ?? 0) / 100)}
                          </Text>
                          <Text style={[styles.pointerLabelLine, { color: EXPENSE_COLOR }]}>
                            ↓{formatAmount((activePoint.expense ?? 0) / 100)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  )
                })()}
              </View>
            </View>
          ) : (
            <Text style={styles.emptyText}>No monthly data available</Text>
          )
        )}
        <Text style={styles.axisCaption}>
          {period === 'daily' ? 'Date' : period === 'weekly' ? 'Week' : 'Month'} · Amount (₹)
        </Text>
      </View>

      {/* Category breakdown */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Categories (Expense) · {MONTH_NAMES[selectedMonth - 1]} {selectedYear}</Text>
        {pieData.length > 0 ? (
          <>
            <View style={styles.pieRow}>
              <PieChart
                data={pieData}
                radius={65}
                innerRadius={35}
                innerCircleColor="#ffffff"
                focusOnPress
                onPress={(item: any, index: number) => {
                  const cat = categories[index]
                  if (cat) setSelectedSlice({ label: cat.category, value: cat.amount })
                }}
              />
              <View style={styles.legendContainer}>
                {categories.slice(0, 6).map((c, i) => (
                  <TouchableOpacity
                    key={c.category}
                    style={styles.legendRow}
                    onPress={() => setSelectedSlice({ label: c.category, value: c.amount })}
                  >
                    <View style={[styles.legendColor, { backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }]} />
                    <Text style={styles.legendLabel} numberOfLines={1}>
                      {c.category} ({c.percentage}%)
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {selectedSlice && (
              <View style={styles.sliceDetail}>
                <Text style={styles.sliceDetailText}>
                  {selectedSlice.label}: {formatAmount(selectedSlice.value / 100)}
                </Text>
              </View>
            )}
          </>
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
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  summaryCard: { flex: 1, backgroundColor: '#ffffff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#e2e8f0' },
  summaryLabel: { fontSize: 11, color: '#64748b', fontWeight: '600', textTransform: 'uppercase', marginBottom: 6 },
  summaryValue: { fontSize: 17, fontWeight: '700' },
  changeText: { fontSize: 10, fontWeight: '600', marginTop: 4 },
  changeUp: { color: '#dc2626' },
  changeDown: { color: '#16a34a' },
  toggle: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 10, padding: 4, marginBottom: 16 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  toggleBtnActive: { backgroundColor: '#ffffff' },
  toggleText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  toggleTextActive: { color: '#0f172a' },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginBottom: 16 },
  monthNavBtn: { paddingHorizontal: 14, paddingVertical: 6 },
  monthNavArrow: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  monthNavArrowDisabled: { color: '#cbd5e1' },
  monthNavLabel: { fontSize: 14, fontWeight: '700', color: '#0f172a', minWidth: 110, textAlign: 'center' },
  card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 20 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  legendRowInline: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendLabelSmall: { fontSize: 10, color: '#64748b', fontWeight: '600' },
  chartRow: { flexDirection: 'row', alignItems: 'flex-start' },
  yAxisLabels: { justifyContent: 'space-between', height: 180, paddingRight: 4, paddingBottom: 20 },
  axisTickText: { fontSize: 9, color: '#94a3b8' },
  axisCaption: { fontSize: 10, color: '#94a3b8', textAlign: 'center', marginTop: 8 },
  emptyText: { textAlign: 'center', color: '#94a3b8', fontSize: 14, marginVertical: 30 },
  pieRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 12 },
  legendContainer: { flex: 1, gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendColor: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 12, fontWeight: '500', color: '#475569' },
  sliceDetail: { marginTop: 14, padding: 10, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center' },
  sliceDetailText: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  tooltip: { backgroundColor: '#0f172a', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  tooltipText: { color: '#ffffff', fontSize: 11, fontWeight: '600', textAlign: 'center' },
  tooltipDateText: { color: '#94a3b8', fontSize: 9, fontWeight: '500', marginBottom: 2, textAlign: 'center' },
  pointerLabel: { backgroundColor: '#0f172a', borderRadius: 8, padding: 8 },
  pointerLabelTitle: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  pointerLabelLine: { fontSize: 10, fontWeight: '600' },
})