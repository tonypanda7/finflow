import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  FlatList,
  Dimensions
} from 'react-native'
import { useTheme } from '../../theme/ThemeContext'
import { fonts } from '../../theme/color'
import { categoryMeta, CATEGORY_META, CategoryKey } from '../../theme/categories'
import AmountText from '../../components/AmountText'
import EmptyState from '../../components/EmptyState'
import {
  Utensils,
  Car,
  ShoppingBag,
  Activity,
  Lightbulb,
  Tv,
  Coins,
  TrendingUp,
  ArrowLeftRight,
  HelpCircle,
  Plus,
  Edit2,
  X,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ChevronRight
} from 'lucide-react-native'

interface Budget {
  category: CategoryKey
  limitAmount: number // in paise
  spentAmount: number // in paise
}

const getCategoryIcon = (category: string, size = 20, color = '#64748b') => {
  switch (category.toUpperCase()) {
    case 'FOOD': return <Utensils size={size} color={color} />
    case 'TRANSPORT': return <Car size={size} color={color} />
    case 'SHOPPING': return <ShoppingBag size={size} color={color} />
    case 'HEALTH': return <Activity size={size} color={color} />
    case 'UTILITIES': return <Lightbulb size={size} color={color} />
    case 'ENTERTAINMENT': return <Tv size={size} color={color} />
    case 'SALARY': return <Coins size={size} color={color} />
    case 'INVESTMENT': return <TrendingUp size={size} color={color} />
    case 'TRANSFER': return <ArrowLeftRight size={size} color={color} />
    default: return <HelpCircle size={size} color={color} />
  }
}

export default function BudgetScreen() {
  const { colors, dark } = useTheme()

  // 1. Mock Budget Data for current and past month
  const [selectedMonth, setSelectedMonth] = useState<'JULY' | 'JUNE'>('JULY')
  
  const [julyBudgets, setJulyBudgets] = useState<Budget[]>([
    { category: 'FOOD', limitAmount: 1500000, spentAmount: 1245000 },
    { category: 'TRANSPORT', limitAmount: 500000, spentAmount: 420000 },
    { category: 'SHOPPING', limitAmount: 1200000, spentAmount: 1180000 },
    { category: 'ENTERTAINMENT', limitAmount: 800000, spentAmount: 920000 },
    { category: 'UTILITIES', limitAmount: 600000, spentAmount: 310000 },
    { category: 'HEALTH', limitAmount: 400000, spentAmount: 150000 }
  ])

  const [juneBudgets, setJuneBudgets] = useState<Budget[]>([
    { category: 'FOOD', limitAmount: 1500000, spentAmount: 1480000 },
    { category: 'TRANSPORT', limitAmount: 500000, spentAmount: 380000 },
    { category: 'SHOPPING', limitAmount: 1000000, spentAmount: 890000 },
    { category: 'ENTERTAINMENT', limitAmount: 800000, spentAmount: 790000 },
    { category: 'UTILITIES', limitAmount: 600000, spentAmount: 595000 },
    { category: 'HEALTH', limitAmount: 400000, spentAmount: 320000 }
  ])

  // Get active lists based on tab selection
  const currentBudgets = selectedMonth === 'JULY' ? julyBudgets : juneBudgets
  const setBudgets = selectedMonth === 'JULY' ? setJulyBudgets : setJuneBudgets

  // 2. State for Add/Edit Modal
  const [modalVisible, setModalVisible] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('FOOD')
  const [limitInput, setLimitInput] = useState('')
  const [spentInput, setSpentInput] = useState('') // For simulating mock spending in the add modal

  // 3. Stats Calculation
  const totalLimit = currentBudgets.reduce((sum, b) => sum + b.limitAmount, 0)
  const totalSpent = currentBudgets.reduce((sum, b) => sum + b.spentAmount, 0)
  const totalRemaining = totalLimit - totalSpent
  const overallProgress = totalLimit > 0 ? (totalSpent / totalLimit) : 0

  // 4. Modal Handlers
  const handleOpenAdd = () => {
    // Find first category that doesn't have a budget yet
    const existingCats = currentBudgets.map(b => b.category)
    const unusedCat = (Object.keys(CATEGORY_META) as CategoryKey[]).find(cat => !existingCats.includes(cat) && cat !== 'UNIDENTIFIED' && cat !== 'SALARY') || 'FOOD'
    
    setIsEditing(false)
    setSelectedCategory(unusedCat)
    setLimitInput('')
    setSpentInput('0')
    setModalVisible(true)
  }

  const handleOpenEdit = (budget: Budget) => {
    setIsEditing(true)
    setSelectedCategory(budget.category)
    setLimitInput((budget.limitAmount / 100).toString())
    setSpentInput((budget.spentAmount / 100).toString())
    setModalVisible(true)
  }

  const handleSaveBudget = () => {
    const limitFloat = parseFloat(limitInput)
    if (isNaN(limitFloat) || limitFloat <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid positive number for the budget limit.')
      return
    }

    const limitPaise = Math.round(limitFloat * 100)
    const spentFloat = parseFloat(spentInput)
    const spentPaise = isNaN(spentFloat) ? 0 : Math.round(spentFloat * 100)

    if (isEditing) {
      // Edit budget
      setBudgets(prev => prev.map(b => b.category === selectedCategory ? { ...b, limitAmount: limitPaise, spentAmount: spentPaise } : b))
      Alert.alert('Success', 'Budget limit updated successfully!')
    } else {
      // Add budget
      // Check if already exists (shouldn't happen in add mode UI, but double-check)
      if (currentBudgets.some(b => b.category === selectedCategory)) {
        Alert.alert('Duplicate Category', 'A budget for this category already exists.')
        return
      }
      setBudgets(prev => [...prev, { category: selectedCategory, limitAmount: limitPaise, spentAmount: spentPaise }])
      Alert.alert('Success', 'Budget created successfully!')
    }

    setModalVisible(false)
  }

  const handleDeleteBudget = (categoryToDelete: CategoryKey) => {
    Alert.alert(
      'Delete Budget',
      `Are you sure you want to remove the budget for ${categoryMeta(categoryToDelete).label}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setBudgets(prev => prev.filter(b => b.category !== categoryToDelete))
            setModalVisible(false)
          }
        }
      ]
    )
  }

  // Get categories available for adding
  const existingCategories = currentBudgets.map(b => b.category)
  const addableCategories = (Object.keys(CATEGORY_META) as CategoryKey[])
    .filter(cat => !existingCategories.includes(cat) && cat !== 'UNIDENTIFIED' && cat !== 'SALARY')

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Scroll View */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Month Selector Tabs */}
        <View style={[styles.tabContainer, { backgroundColor: colors.muted }]}>
          <TouchableOpacity
            style={[styles.tabButton, selectedMonth === 'JULY' && { backgroundColor: colors.card }]}
            onPress={() => setSelectedMonth('JULY')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, selectedMonth === 'JULY' && styles.activeTabText, { color: colors.foreground }]}>
              July 2026
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, selectedMonth === 'JUNE' && { backgroundColor: colors.card }]}
            onPress={() => setSelectedMonth('JUNE')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, selectedMonth === 'JUNE' && styles.activeTabText, { color: colors.foreground }]}>
              June 2026
            </Text>
          </TouchableOpacity>
        </View>

        {/* Overall Stats Card */}
        <View style={[styles.statsCard, { backgroundColor: dark ? '#1A1A1E' : '#0F172A' }]}>
          <View style={styles.statsHeader}>
            <View>
              <Text style={styles.statsLabel}>TOTAL MONTHLY BUDGET</Text>
              <AmountText paise={totalLimit} style={styles.statsValue} />
            </View>
            <View style={styles.statsIconWrap}>
              <Calendar size={22} color="#ffffff" />
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressRow}>
              <Text style={styles.progressPercentText}>
                {(overallProgress * 100).toFixed(0)}% Spent
              </Text>
              <AmountText paise={totalSpent} style={styles.progressAmt} />
            </View>
            <View style={styles.overallProgressBarBg}>
              <View
                style={[
                  styles.overallProgressBarFill,
                  {
                    width: `${Math.min(100, overallProgress * 100)}%`,
                    backgroundColor: overallProgress > 1 ? '#ef4444' : overallProgress > 0.85 ? '#f59e0b' : '#22c55e'
                  }
                ]}
              />
            </View>
          </View>

          {/* Sub Stats Row */}
          <View style={styles.subStatsRow}>
            <View>
              <Text style={styles.subStatsLabel}>Spent</Text>
              <AmountText paise={totalSpent} style={styles.subStatsAmtSpent} />
            </View>
            <View style={styles.verticalDivider} />
            <View>
              <Text style={styles.subStatsLabel}>{totalRemaining >= 0 ? 'Remaining' : 'Over Budget'}</Text>
              <AmountText
                paise={Math.abs(totalRemaining)}
                style={StyleSheet.flatten([
                  styles.subStatsAmtRemaining,
                  totalRemaining < 0 && { color: '#ef4444' }
                ])}
              />
            </View>
          </View>
        </View>

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Category Budgets</Text>
          {addableCategories.length > 0 && (
            <TouchableOpacity style={styles.addButton} onPress={handleOpenAdd} activeOpacity={0.8}>
              <Plus size={16} color="#e8384f" />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Budget Cards List */}
        {currentBudgets.length === 0 ? (
          <EmptyState
            icon="📊"
            title="No budgets set"
            message="Create monthly budgets for your categories to start keeping track of your spends."
          />
        ) : (
          currentBudgets.map((item) => {
            const meta = categoryMeta(item.category)
            const progress = item.limitAmount > 0 ? item.spentAmount / item.limitAmount : 0
            const isExceeded = item.spentAmount > item.limitAmount
            const isWarning = !isExceeded && progress >= 0.85

            let statusText = 'On Track'
            let statusColor = '#22c55e'
            let StatusIcon = CheckCircle2

            if (isExceeded) {
              statusText = 'Exceeded'
              statusColor = '#ef4444'
              StatusIcon = AlertTriangle
            } else if (isWarning) {
              statusText = 'Critical'
              statusColor = '#f59e0b'
              StatusIcon = AlertTriangle
            }

            return (
              <TouchableOpacity
                key={item.category}
                style={[styles.budgetCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                activeOpacity={0.8}
                onPress={() => handleOpenEdit(item)}
              >
                <View style={styles.budgetCardHeader}>
                  <View style={styles.categoryInfo}>
                    <View style={[styles.categoryIconBg, { backgroundColor: meta.color + '15' }]}>
                      {getCategoryIcon(item.category, 20, meta.color)}
                    </View>
                    <View>
                      <Text style={[styles.categoryLabel, { color: colors.foreground }]}>
                        {meta.label}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
                        <StatusIcon size={10} color={statusColor} style={{ marginRight: 3 }} />
                        <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusText}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <AmountText paise={item.limitAmount} style={styles.budgetLimitText} />
                    <Text style={[styles.budgetSubText, { color: colors.mutedForeground }]}>Limit</Text>
                  </View>
                </View>

                {/* Progress bar inside card */}
                <View style={styles.budgetProgressSection}>
                  <View style={styles.cardProgressBarBg}>
                    <View
                      style={[
                        styles.cardProgressBarFill,
                        {
                          width: `${Math.min(100, progress * 100)}%`,
                          backgroundColor: statusColor
                        }
                      ]}
                    />
                  </View>
                  <View style={styles.budgetCardFooter}>
                    <Text style={[styles.spentText, { color: colors.mutedForeground }]}>
                      Spent: <AmountText paise={item.spentAmount} style={styles.spentAmountInline} />
                    </Text>
                    <Text style={[styles.remainingText, { color: isExceeded ? '#ef4444' : colors.mutedForeground }]}>
                      {isExceeded ? 'Over by: ' : 'Left: '}
                      <AmountText
                        paise={Math.abs(item.limitAmount - item.spentAmount)}
                        style={styles.remainingAmountInline}
                      />
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            )
          })
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Add / Edit Budget Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            
            {/* Modal Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                {isEditing ? 'Modify Budget' : 'Create Budget'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <View style={styles.modalBody}>
              {/* Category Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>CATEGORY</Text>
                
                {isEditing ? (
                  // Locked category display in Edit Mode
                  <View style={[styles.lockedCategory, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <View style={[styles.categoryIconBg, { backgroundColor: categoryMeta(selectedCategory).color + '15' }]}>
                      {getCategoryIcon(selectedCategory, 20, categoryMeta(selectedCategory).color)}
                    </View>
                    <Text style={[styles.lockedCategoryText, { color: colors.foreground }]}>
                      {categoryMeta(selectedCategory).label}
                    </Text>
                  </View>
                ) : (
                  // FlatList of available categories in Add Mode
                  <View style={styles.categoryPickerWrap}>
                    {addableCategories.length === 0 ? (
                      <Text style={{ color: '#ef4444', fontSize: 13 }}>All categories already have a budget set.</Text>
                    ) : (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 60 }}>
                        {addableCategories.map(cat => {
                          const meta = categoryMeta(cat)
                          const isSelected = selectedCategory === cat
                          return (
                            <TouchableOpacity
                              key={cat}
                              style={[
                                styles.pickerItem,
                                { borderColor: isSelected ? '#e8384f' : colors.border },
                                isSelected && { backgroundColor: '#e8384f15' }
                              ]}
                              onPress={() => setSelectedCategory(cat)}
                            >
                              <View style={[styles.categoryIconBg, { backgroundColor: meta.color + '15', marginRight: 4 }]}>
                                {getCategoryIcon(cat, 16, meta.color)}
                              </View>
                              <Text style={[styles.pickerItemText, { color: colors.foreground }]}>{meta.label}</Text>
                            </TouchableOpacity>
                          )
                        })}
                      </ScrollView>
                    )}
                  </View>
                )}
              </View>

              {/* Limit Input */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>BUDGET LIMIT (₹)</Text>
                <TextInput
                  style={[styles.textInput, { color: colors.foreground, backgroundColor: colors.muted, borderColor: colors.border }]}
                  placeholder="e.g. 5000"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="numeric"
                  value={limitInput}
                  onChangeText={setLimitInput}
                />
              </View>

              {/* Spent Input (Only for mock testing / adjustments) */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>SIMULATED SPEND (₹)</Text>
                <TextInput
                  style={[styles.textInput, { color: colors.foreground, backgroundColor: colors.muted, borderColor: colors.border }]}
                  placeholder="e.g. 2450"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="numeric"
                  value={spentInput}
                  onChangeText={setSpentInput}
                />
                <Text style={styles.helperText}>
                  Use this to mock your current expenditure in this category.
                </Text>
              </View>
            </View>

            {/* Modal Footer / Buttons */}
            <View style={styles.modalFooter}>
              {isEditing && (
                <TouchableOpacity
                  style={[styles.deleteButtonModal]}
                  onPress={() => handleDeleteBudget(selectedCategory)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.deleteButtonModalText}>Delete</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity
                style={[styles.saveButtonModal, { flex: isEditing ? 2 : 1 }]}
                onPress={handleSaveBudget}
                activeOpacity={0.8}
              >
                <Text style={styles.saveButtonModalText}>
                  {isEditing ? 'Save Limits' : 'Add Budget'}
                </Text>
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 12,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabText: {
    fontSize: 13,
    fontFamily: fonts.bodyMedium,
    opacity: 0.6,
  },
  activeTabText: {
    fontFamily: fonts.bodyBold,
    opacity: 1,
  },
  statsCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  statsLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontFamily: fonts.bodySemi,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  statsValue: {
    color: '#ffffff',
    fontSize: 28,
    fontFamily: fonts.bodyBold,
  },
  statsIconWrap: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    padding: 10,
    borderRadius: 12,
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 6,
  },
  progressPercentText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: fonts.bodySemi,
  },
  progressAmt: {
    color: '#e2e8f0',
    fontSize: 12,
    fontFamily: fonts.bodyMedium,
  },
  overallProgressBarBg: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  overallProgressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  subStatsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 14,
  },
  verticalDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 24,
  },
  subStatsLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontFamily: fonts.bodyMedium,
    marginBottom: 2,
  },
  subStatsAmtSpent: {
    color: '#f8fafc',
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  subStatsAmtRemaining: {
    color: '#22c55e',
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#e8384f12',
  },
  addButtonText: {
    color: '#e8384f',
    fontSize: 12,
    fontFamily: fonts.bodyBold,
    marginLeft: 4,
  },
  budgetCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  budgetCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIconBg: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  categoryLabel: {
    fontSize: 14,
    fontFamily: fonts.bodyBold,
    marginBottom: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 9,
    fontFamily: fonts.bodyBold,
    textTransform: 'uppercase',
  },
  budgetLimitText: {
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  budgetSubText: {
    fontSize: 10,
    fontFamily: fonts.bodyMedium,
    marginTop: 2,
  },
  budgetProgressSection: {
    marginTop: 4,
  },
  cardProgressBarBg: {
    height: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  cardProgressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  budgetCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  spentText: {
    fontSize: 11,
    fontFamily: fonts.bodyMedium,
  },
  spentAmountInline: {
    fontSize: 11,
    fontFamily: fonts.bodySemi,
  },
  remainingText: {
    fontSize: 11,
    fontFamily: fonts.bodyMedium,
  },
  remainingAmountInline: {
    fontSize: 11,
    fontFamily: fonts.bodySemi,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: fonts.bodyBold,
  },
  modalBody: {
    paddingVertical: 20,
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: fonts.bodyBold,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  lockedCategory: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  lockedCategoryText: {
    fontSize: 15,
    fontFamily: fonts.bodySemi,
  },
  categoryPickerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginRight: 8,
  },
  pickerItemText: {
    fontSize: 12,
    fontFamily: fonts.bodyMedium,
  },
  textInput: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    fontFamily: fonts.bodyMedium,
  },
  helperText: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 4,
    fontFamily: fonts.body,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    paddingBottom: 16,
  },
  deleteButtonModal: {
    flex: 1,
    backgroundColor: '#fef2f2',
    borderWidth: 1.5,
    borderColor: '#fee2e2',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonModalText: {
    color: '#ef4444',
    fontSize: 14,
    fontFamily: fonts.bodyBold,
  },
  saveButtonModal: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonModalText: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: fonts.bodyBold,
  },
})
