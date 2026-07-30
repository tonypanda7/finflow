import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Animated } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { BarChart, LineChart, PieChart } from 'react-native-gifted-charts'
import { analyticsAPI } from '../../services/api'
import AmountText from '../../components/AmountText'
import { useTheme } from '../../theme/ThemeContext'
import { fonts, RED } from '../../theme/color'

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
const buildYAxisLabels = (maxValue: number, sections: number): string[] => {
  const safeMax = maxValue > 0 ? maxValue : 100
  return Array.from({ length: sections + 1 }, (_, i) => {
    const val = safeMax - (safeMax / sections) * i
    return formatAmount(val)
  })
}

export default function AnalyticsScreen() {
  const { colors } = useTheme()
  const [period, setPeriod] = useState<Period>('daily')
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState<any>(null)
  const [daily, setDaily] = useState<any[]>([])
  const [weekly, setWeekly] = useState<any[]>([])
  const [monthly, setMonthly] = useState<any[]>([])
  const [selectedPoint, setSelectedPoint] = useState<any>(null)

  // Category specific states
  const [categories, setCategories] = useState<any[]>([])
  const [catPeriod, setCatPeriod] = useState<Period>('monthly')
  const [catDate, setCatDate] = useState<Date>(new Date())
  const [catLoading, setCatLoading] = useState(false)
  const [selectedSlice, setSelectedSlice] = useState<{ label: string; value: number } | null>(null)

  const catAnimVal = React.useRef(new Animated.Value(0)).current

  useEffect(() => {
    catAnimVal.setValue(0)
    Animated.timing(catAnimVal, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start()
  }, [catPeriod, catDate, categories])

  const catRotate = catAnimVal.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  })
  const catScale = catAnimVal.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1]
  })

  useEffect(() => {
    setSelectedPoint(null)
  }, [period])

  // Reset selected slice when changing category period
  useEffect(() => {
    setSelectedSlice(null)
  }, [catPeriod])

  const now = new Date()
  const [selectedYear, setSelectedYear] = useState(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1) // 1-12
  const isCurrentMonth = selectedYear === now.getFullYear() && selectedMonth === now.getMonth() + 1

  const goPrevMonth = () => {
    if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear(y => y - 1) }
    else setSelectedMonth(m => m - 1)
  }
  const goNextMonth = () => {
    if (isCurrentMonth) return
    if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear(y => y + 1) }
    else setSelectedMonth(m => m + 1)
  }

  // Date navigation for Categories
  const goPrevCatPeriod = () => {
    const nextDate = new Date(catDate)
    if (catPeriod === 'daily') {
      nextDate.setDate(nextDate.getDate() - 1)
    } else if (catPeriod === 'weekly') {
      nextDate.setDate(nextDate.getDate() - 7)
    } else {
      nextDate.setMonth(nextDate.getMonth() - 1)
    }
    setCatDate(nextDate)
  }

  const goNextCatPeriod = () => {
    const nextDate = new Date(catDate)
    if (catPeriod === 'daily') {
      nextDate.setDate(nextDate.getDate() + 1)
    } else if (catPeriod === 'weekly') {
      nextDate.setDate(nextDate.getDate() + 7)
    } else {
      nextDate.setMonth(nextDate.getMonth() + 1)
    }
    if (nextDate.getTime() > new Date().getTime()) {
      setCatDate(new Date())
    } else {
      setCatDate(nextDate)
    }
  }

  const isCurrentCatPeriod = () => {
    const today = new Date()
    if (catPeriod === 'daily') {
      return catDate.getFullYear() === today.getFullYear() &&
             catDate.getMonth() === today.getMonth() &&
             catDate.getDate() === today.getDate()
    } else if (catPeriod === 'weekly') {
      const getStartOfWeek = (d: Date) => {
        const day = d.getDay()
        const diff = d.getDate() - day + (day === 0 ? -6 : 1)
        const res = new Date(d)
        res.setDate(diff)
        res.setHours(0,0,0,0)
        return res
      }
      return getStartOfWeek(catDate).getTime() >= getStartOfWeek(today).getTime()
    } else {
      return catDate.getFullYear() === today.getFullYear() &&
             catDate.getMonth() === today.getMonth()
    }
  }

  const getCatPeriodLabel = () => {
    if (catPeriod === 'daily') {
      return catDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } else if (catPeriod === 'weekly') {
      const day = catDate.getDay()
      const diff = catDate.getDate() - day + (day === 0 ? -6 : 1)
      const start = new Date(catDate)
      start.setDate(diff)
      const end = new Date(start)
      end.setDate(start.getDate() + 6)
      const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      return `${fmt(start)} - ${fmt(end)}`
    } else {
      return catDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    }
  }

  const loadData = async (year: number, month: number) => {
    try {
      setLoading(true)
      const nowVal = new Date()
      const localDateStr = `${nowVal.getFullYear()}-${String(nowVal.getMonth() + 1).padStart(2, '0')}-${String(nowVal.getDate()).padStart(2, '0')}`
      const [sumRes, dayRes, weekRes, monRes] = await Promise.all([
        analyticsAPI.summary(),
        analyticsAPI.daily(year, month, localDateStr),
        analyticsAPI.weekly(year, month),
        analyticsAPI.monthly()
      ])
      setSummary(sumRes.data.data)
      setDaily(dayRes.data.data || [])
      setWeekly(weekRes.data.data || [])
      setMonthly(monRes.data.data || [])
    } catch (err) {
      console.error('Analytics load error:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadCategories = async (period: Period, dateObj: Date) => {
    try {
      setCatLoading(true)
      const dateStr = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`
      const res = await analyticsAPI.categories(undefined, period, dateStr)
      setCategories(res.data.data || [])
      setSelectedSlice(null)
    } catch (err) {
      console.error('Error loading category analytics:', err)
    } finally {
      setCatLoading(false)
    }
  }

  // Refetch whenever variables change or tab comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData(selectedYear, selectedMonth)
      loadCategories(catPeriod, catDate)
    }, [selectedYear, selectedMonth, catPeriod, catDate])
  )

  const formatDayLabel = (dateStr?: string): string => {
    if (!dateStr) return ''
    const parts = dateStr.split('-')
    if (parts.length !== 3) return ''
    const y = parseInt(parts[0], 10)
    const m = parseInt(parts[1], 10) - 1
    const d = parseInt(parts[2], 10)
    const dObj = new Date(y, m, d)
    if (isNaN(dObj.getTime())) return ''
    return dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const barData = daily.flatMap((d, i) => {
    let fullDate = '';
    if (d.date) {
      const parts = d.date.split('-');
      if (parts.length === 3) {
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const dayVal = parseInt(parts[2], 10);
        const dObj = new Date(y, m, dayVal);
        fullDate = isNaN(dObj.getTime()) ? '' : dObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      }
    }
    return [
      {
        value: (d.income ?? 0) / 100,
        label: formatDayLabel(d.date),
        frontColor: INCOME_COLOR,
        gradientColor: '#6ee7b7',
        spacing: 2,
        labelWidth: 32,
        fullDate,
      },
      {
        value: (d.expense ?? 0) / 100,
        frontColor: EXPENSE_COLOR,
        gradientColor: '#a5b4fc',
        spacing: 8,
        fullDate,
      },
    ];
  })
  const maxBarValue = Math.max(...barData.map(b => b.value), 100)

  const weeklyBarData = weekly.flatMap((w, i) => ([
    {
      value: (w.income ?? 0) / 100,
      label: w.label ? w.label.split(' ')[0] + ' ' + w.label.split(' ')[1] : '',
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

  const PIE_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']
  const pieData = categories.slice(0, 6).map((c, i) => ({
    value: c.percentage,
    color: PIE_COLORS[i % PIE_COLORS.length],
    text: `${c.percentage}%`,
    label: c.category,
  }))

  const memoizedChart = useMemo(() => (
    <LineChart
      key={period}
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
      xAxisColor={colors.border}
      yAxisThickness={0}
      hideYAxisText
      noOfSections={4}
      maxValue={maxLineValue * 1.1}
      xAxisLabelTextStyle={{ fontSize: 9, color: colors.mutedForeground }}
      isAnimated
      initialSpacing={20}
      endSpacing={20}
      spacing={monthlySpacing}
      pointerConfig={{
        pointerStripHeight: 160,
        pointerStripColor: colors.border,
        pointerStripWidth: 1,
        pointerColor: colors.foreground,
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
  ), [incomeLineData, expenseLineData, monthlySpacing, maxLineValue, monthly, colors.border, colors.foreground, colors.mutedForeground, period])

  if (loading) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    )
  }

  const thisMonth = summary?.thisMonth
  const net = thisMonth ? thisMonth.income - thisMonth.expense : 0

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>

      {/* Summary cards */}
      {summary && (
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground, fontFamily: fonts.bodyBold }]}>Income</Text>
            <AmountText paise={thisMonth.income} type="INCOME" style={[styles.summaryValue, { color: colors.foreground, fontFamily: fonts.bodyBold }]} />
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground, fontFamily: fonts.bodyBold }]}>Expense</Text>
            <AmountText paise={thisMonth.expense} type="EXPENSE" style={[styles.summaryValue, { color: colors.foreground, fontFamily: fonts.bodyBold }]} />
            <Text style={[styles.changeText, { fontFamily: fonts.body }, summary.expenseChange > 0 ? styles.changeUp : styles.changeDown]}>
              {summary.expenseChange > 0 ? '↑' : '↓'} {Math.abs(summary.expenseChange)}% vs last month
            </Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground, fontFamily: fonts.bodyBold }]}>Net</Text>
            <Text style={[styles.summaryValue, { color: net >= 0 ? INCOME_COLOR : EXPENSE_COLOR, fontFamily: fonts.bodyBold }]}>
              {net >= 0 ? '+' : '−'}{formatAmount(Math.abs(net) / 100)}
            </Text>
          </View>
        </View>
      )}

      {/* Period toggle */}
      <View style={[styles.toggle, { backgroundColor: colors.muted }]}>
        {(['daily', 'weekly', 'monthly'] as Period[]).map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.toggleBtn, period === p && [styles.toggleBtnActive, { backgroundColor: colors.card }]]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.toggleText, { fontFamily: fonts.bodyBold }, period === p ? { color: colors.foreground } : { color: colors.mutedForeground }]}>
              {p === 'daily' ? 'Daily' : p === 'weekly' ? 'Weekly' : 'Monthly (6m)'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Month navigation — relevant to daily (for categories) and weekly */}
      {(period === 'daily' || period === 'weekly') && (
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={goPrevMonth} style={styles.monthNavBtn}>
            <Text style={[styles.monthNavArrow, { color: colors.foreground, fontFamily: fonts.bodyBold }]}>‹</Text>
          </TouchableOpacity>
          <Text style={[styles.monthNavLabel, { color: colors.foreground, fontFamily: fonts.bodyBold }]}>{MONTH_NAMES[selectedMonth - 1]} {selectedYear}</Text>
          <TouchableOpacity onPress={goNextMonth} disabled={isCurrentMonth} style={styles.monthNavBtn}>
            <Text style={[styles.monthNavArrow, { fontFamily: fonts.bodyBold }, isCurrentMonth ? { color: colors.muted } : { color: colors.foreground }]}>›</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bar / Line chart */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: fonts.bodyBold }]}>
            {period === 'daily' ? 'Daily Income vs Expense' : period === 'weekly' ? 'Weekly Income vs Expense' : 'Monthly Income vs Expense'}
          </Text>
          <View style={styles.legendRowInline}>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: INCOME_COLOR }]} />
              <Text style={[styles.legendLabelSmall, { color: colors.mutedForeground, fontFamily: fonts.body }]}>Income</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: EXPENSE_COLOR }]} />
              <Text style={[styles.legendLabelSmall, { color: colors.mutedForeground, fontFamily: fonts.body }]}>Expense</Text>
            </View>
          </View>
        </View>

        {period === 'daily' ? (
          barData.length > 0 ? (
            <View style={styles.chartRow}>
              <View style={styles.yAxisLabels}>
                {buildYAxisLabels(maxBarValue, 4).map((label, i) => (
                  <Text key={i} style={[styles.axisTickText, { color: colors.mutedForeground, fontFamily: fonts.mono }]}>{label}</Text>
                ))}
              </View>
              <BarChart
                key={period}
                data={barData}
                width={250}
                height={180}
                barWidth={10}
                roundedTop
                hideRules
                showGradient
                xAxisThickness={1}
                xAxisColor={colors.border}
                yAxisThickness={0}
                hideYAxisText
                noOfSections={4}
                maxValue={maxBarValue * 1.1}
                xAxisLabelTextStyle={{ fontSize: 8, color: colors.mutedForeground, fontFamily: fonts.mono }}
                isAnimated
                focusBarOnPress
                activeOpacity={0.7}
                renderTooltip={(item: any) => (
                  <View style={[styles.tooltip, { backgroundColor: colors.foreground === '#FAFAFA' ? '#161616' : '#0f172a', borderColor: colors.border, borderWidth: 1 }]}>
                    {item.fullDate ? <Text style={[styles.tooltipDateText, { color: colors.mutedForeground, fontFamily: fonts.body }]}>{item.fullDate}</Text> : null}
                    <Text style={[styles.tooltipText, { color: colors.foreground === '#FAFAFA' ? '#FAFAFA' : '#ffffff', fontFamily: fonts.monoSemi }]}>{formatAmount(item.value)}</Text>
                  </View>
                )}
              />
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: fonts.body }]}>No daily data available</Text>
          )
        ) : period === 'weekly' ? (
          weeklyBarData.length > 0 ? (
            <View style={styles.chartRow}>
              <View style={styles.yAxisLabels}>
                {buildYAxisLabels(maxWeeklyBarValue, 4).map((label, i) => (
                  <Text key={i} style={[styles.axisTickText, { color: colors.mutedForeground, fontFamily: fonts.mono }]}>{label}</Text>
                ))}
              </View>
              <BarChart
                key={period}
                data={weeklyBarData}
                width={250}
                height={180}
                barWidth={12}
                roundedTop
                hideRules
                showGradient
                xAxisThickness={1}
                xAxisColor={colors.border}
                yAxisThickness={0}
                hideYAxisText
                noOfSections={4}
                maxValue={maxWeeklyBarValue * 1.1}
                xAxisLabelTextStyle={{ fontSize: 9, color: colors.mutedForeground, fontFamily: fonts.mono }}
                isAnimated
                focusBarOnPress
                activeOpacity={0.7}
                renderTooltip={(item: any) => (
                  <View style={[styles.tooltip, { backgroundColor: colors.foreground === '#FAFAFA' ? '#161616' : '#0f172a', borderColor: colors.border, borderWidth: 1 }]}>
                    <Text style={[styles.tooltipText, { color: colors.foreground === '#FAFAFA' ? '#FAFAFA' : '#ffffff', fontFamily: fonts.monoSemi }]}>{item.fullLabel}</Text>
                    <Text style={[styles.tooltipText, { color: colors.foreground === '#FAFAFA' ? '#FAFAFA' : '#ffffff', fontFamily: fonts.monoSemi }]}>{formatAmount(item.value)}</Text>
                  </View>
                )}
              />
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: fonts.body }]}>No weekly data available</Text>
          )
        ) : (
          incomeLineData.length > 0 ? (
            <View style={styles.chartRow}>
              <View style={styles.yAxisLabels}>
                {buildYAxisLabels(maxLineValue, 4).map((label, i) => (
                  <Text key={i} style={[styles.axisTickText, { color: colors.mutedForeground, fontFamily: fonts.mono }]}>{label}</Text>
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
                        top: 65,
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
                          backgroundColor: colors.card,
                          borderWidth: 1,
                          borderColor: colors.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                          alignSelf: 'center',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.3,
                          shadowRadius: 3,
                          elevation: 5,
                        }}
                      >
                        <Text style={[styles.pointerLabelTitle, { color: colors.foreground, fontFamily: fonts.bodyBold, marginBottom: 2, textAlign: 'center' }]}>{month}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={[styles.pointerLabelLine, { color: INCOME_COLOR, fontFamily: fonts.mono }]}>
                            ↑{formatAmount((activePoint.income ?? 0) / 100)}
                          </Text>
                          <Text style={[styles.pointerLabelLine, { color: EXPENSE_COLOR, fontFamily: fonts.mono }]}>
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
            <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: fonts.body }]}>No monthly data available</Text>
          )
        )}
        <Text style={[styles.axisCaption, { color: colors.mutedForeground, fontFamily: fonts.body }]}>
          {period === 'daily' ? 'Date' : period === 'weekly' ? 'Week' : 'Month'} · Amount (₹)
        </Text>
      </View>

      {/* Category breakdown (Dynamic daily/weekly/monthly) */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        
        {/* Category toggles */}
        <View style={[styles.toggle, { backgroundColor: colors.muted, marginBottom: 12 }]}>
          {(['daily', 'weekly', 'monthly'] as Period[]).map(p => (
            <TouchableOpacity
              key={p}
              style={[styles.toggleBtn, catPeriod === p && [styles.toggleBtnActive, { backgroundColor: colors.card }]]}
              onPress={() => setCatPeriod(p)}
            >
              <Text style={[styles.toggleText, { fontFamily: fonts.bodyBold }, catPeriod === p ? { color: colors.foreground } : { color: colors.mutedForeground }]}>
                {p === 'daily' ? 'Daily' : p === 'weekly' ? 'Weekly' : 'Monthly'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Category Date Navigation */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
          <TouchableOpacity onPress={goPrevCatPeriod} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.foreground, fontFamily: fonts.bodyBold }}>‹</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.foreground, fontFamily: fonts.bodyBold, textAlign: 'center' }}>
            {getCatPeriodLabel()}
          </Text>
          <TouchableOpacity onPress={goNextCatPeriod} disabled={isCurrentCatPeriod()} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={[{ fontSize: 20, fontWeight: '700', fontFamily: fonts.bodyBold }, isCurrentCatPeriod() ? { color: colors.mutedForeground } : { color: colors.foreground }]}>›</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: fonts.bodyBold, marginBottom: 14 }]}>
          Categories (Expense)
        </Text>

        <View style={{ position: 'relative' }}>
          {categories.length > 0 ? (
            <>
              <View style={[styles.pieRow, { opacity: catLoading ? 0.45 : 1 }]}>
                <Animated.View style={{ transform: [{ rotate: catRotate }, { scale: catScale }] }}>
                  <PieChart
                    key={catPeriod + '-' + catDate.getTime()}
                    data={pieData}
                    radius={80}
                    innerRadius={50}
                    innerCircleColor={colors.card}
                    focusOnPress
                    onPress={(item: any, index: number) => {
                      const cat = categories[index]
                      if (cat) setSelectedSlice({ label: cat.category, value: cat.amount })
                    }}
                  />
                </Animated.View>
                <View style={styles.legendContainer}>
                  {categories.slice(0, 6).map((c, i) => (
                    <TouchableOpacity
                      key={c.category}
                      style={styles.legendRow}
                      onPress={() => setSelectedSlice({ label: c.category, value: c.amount })}
                    >
                      <View style={[styles.legendColor, { backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }]} />
                      <Text style={[styles.legendLabel, { color: colors.foreground, fontFamily: fonts.body }]} numberOfLines={1}>
                        {c.category} ({c.percentage}%)
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              {selectedSlice && (
                <View style={[styles.sliceDetail, { backgroundColor: colors.muted, opacity: catLoading ? 0.45 : 1 }]}>
                  <Text style={[styles.sliceDetailText, { color: colors.foreground, fontFamily: fonts.bodyBold }]}>
                    {selectedSlice.label}: {formatAmount(selectedSlice.value / 100)}
                  </Text>
                </View>
              )}
            </>
          ) : (
            !catLoading && (
              <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: fonts.body }]}>
                No category distribution available
              </Text>
            )
          )}

          {catLoading && (
            <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent' }]}>
              <ActivityIndicator size="small" color="#6366f1" />
            </View>
          )}
        </View>
      </View>

    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 120 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  summaryCard: { flex: 1, borderRadius: 16, padding: 14, borderWidth: 1 },
  summaryLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', marginBottom: 6 },
  summaryValue: { fontSize: 17, fontWeight: '700' },
  changeText: { fontSize: 10, fontWeight: '600', marginTop: 4 },
  changeUp: { color: '#dc2626' },
  changeDown: { color: '#16a34a' },
  toggle: { flexDirection: 'row', borderRadius: 10, padding: 4, marginBottom: 16 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  toggleBtnActive: {},
  toggleText: { fontSize: 13, fontWeight: '600' },
  toggleTextActive: {},
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginBottom: 16 },
  monthNavBtn: { paddingHorizontal: 14, paddingVertical: 6 },
  monthNavArrow: { fontSize: 20, fontWeight: '700' },
  monthNavLabel: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  card: { borderRadius: 16, padding: 20, borderWidth: 1, marginBottom: 20 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  legendRowInline: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendLabelSmall: { fontSize: 10, fontWeight: '600' },
  chartRow: { flexDirection: 'row', alignItems: 'flex-start' },
  yAxisLabels: { justifyContent: 'space-between', height: 180, paddingRight: 4, paddingBottom: 20 },
  axisTickText: { fontSize: 9 },
  axisCaption: { fontSize: 10, textAlign: 'center', marginTop: 8 },
  emptyText: { textAlign: 'center', fontSize: 14, marginVertical: 30 },
  pieRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 12 },
  legendContainer: { flex: 1, gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendColor: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 12, fontWeight: '500' },
  sliceDetail: { marginTop: 14, padding: 10, borderRadius: 10, alignItems: 'center' },
  sliceDetailText: { fontSize: 13, fontWeight: '600' },
  tooltip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  tooltipText: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  tooltipDateText: { fontSize: 9, fontWeight: '500', marginBottom: 2, textAlign: 'center' },
  pointerLabel: { borderRadius: 8, padding: 8 },
  pointerLabelTitle: { fontSize: 11, fontWeight: '700' },
  pointerLabelLine: { fontSize: 10, fontWeight: '600' },
})