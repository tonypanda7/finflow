import React, { useState, useCallback } from 'react'
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Switch, Alert, ActivityIndicator } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { reviewAPI } from '../../services/api'
import TransactionCard from '../../components/TransactionCard'
import EmptyState from '../../components/EmptyState'

const VALID_CATEGORIES = [
  { label: '🍔 Food', value: 'FOOD' },
  { label: '🚗 Transport', value: 'TRANSPORT' },
  { label: '🛍️ Shopping', value: 'SHOPPING' },
  { label: '💊 Health', value: 'HEALTH' },
  { label: '💡 Utilities', value: 'UTILITIES' },
  { label: '🎬 Entertainment', value: 'ENTERTAINMENT' },
  { label: '💰 Salary', value: 'SALARY' },
  { label: '📈 Investment', value: 'INVESTMENT' },
  { label: '🔄 Transfer', value: 'TRANSFER' },
  { label: '📦 Other', value: 'OTHER' },
]

export default function ReviewScreen() {
  const [loading, setLoading] = useState(true)
  const [queue, setQueue] = useState<any[]>([])
  const [expandedId, setExpandedId] = useState<string | null>(null)
  
  // Correction State for currently expanded transaction
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [applyToAll, setApplyToAll] = useState(false)
  const [submittingId, setSubmittingId] = useState<string | null>(null)

  const fetchQueue = async () => {
    try {
      setLoading(true)
      const res = await reviewAPI.getQueue()
      setQueue(res.data.transactions || [])
    } catch (err) {
      console.error('Failed to retrieve review queue:', err)
      Alert.alert('Error', 'Failed to retrieve review queue')
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchQueue()
      setExpandedId(null)
      setSelectedCategory(null)
      setApplyToAll(false)
    }, [])
  )

  const handleCardPress = (tx: any) => {
    if (expandedId === tx.id) {
      setExpandedId(null)
      setSelectedCategory(null)
    } else {
      setExpandedId(tx.id)
      setSelectedCategory(tx.category !== 'UNIDENTIFIED' ? tx.category : 'OTHER')
    }
  }

  const handleConfirm = async (txId: string) => {
    if (!selectedCategory) {
      Alert.alert('Error', 'Please select a category')
      return
    }

    try {
      setSubmittingId(txId)
      await reviewAPI.correct(txId, selectedCategory, applyToAll)
      
      Alert.alert('Success', 'Transaction category confirmed')
      
      // Reset state and refetch
      setExpandedId(null)
      setSelectedCategory(null)
      setApplyToAll(false)
      fetchQueue()
    } catch (err: any) {
      console.error('Failed to correct category:', err)
      Alert.alert('Error', err.response?.data?.message || 'Failed to update category')
    } finally {
      setSubmittingId(null)
    }
  }

  if (loading && queue.length === 0) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={queue}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        onRefresh={fetchQueue}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="🎉"
            title="All caught up!"
            message="No transactions need review. Your classifications are fully up to date."
          />
        }
        renderItem={({ item }) => {
          const isExpanded = expandedId === item.id
          const isSubmitting = submittingId === item.id

          return (
            <View style={styles.cardContainer}>
              {/* Review Reason Alert Banner */}
              <View style={styles.reasonBanner}>
                <Text style={styles.reasonText}>
                  🤔 Review Reason: {item.reviewReason || 'Check classification'}
                </Text>
              </View>

              <TransactionCard 
                transaction={item}
                onPress={handleCardPress}
              />

              {isExpanded && (
                <View style={styles.expandedPanel}>
                  <Text style={styles.panelTitle}>Select Correct Category</Text>
                  
                  <View style={styles.categoriesGrid}>
                    {VALID_CATEGORIES.map((cat) => (
                      <TouchableOpacity
                        key={cat.value}
                        style={[
                          styles.categoryBtn,
                          selectedCategory === cat.value && styles.categoryBtnActive
                        ]}
                        onPress={() => setSelectedCategory(cat.value)}
                      >
                        <Text style={[
                          styles.categoryBtnText,
                          selectedCategory === cat.value && styles.categoryBtnTextActive
                        ]}>
                          {cat.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Apply to All similar transaction toggle */}
                  <View style={styles.toggleRow}>
                    <View style={styles.toggleTextContainer}>
                      <Text style={styles.toggleLabel}>Apply to similar transactions</Text>
                      <Text style={styles.toggleSub}>
                        Updates other past transactions with the same merchant/description
                      </Text>
                    </View>
                    <Switch
                      value={applyToAll}
                      onValueChange={setApplyToAll}
                      trackColor={{ false: '#cbd5e1', true: '#a5b4fc' }}
                      thumbColor={applyToAll ? '#6366f1' : '#f4f3f4'}
                    />
                  </View>

                  {/* Action Button */}
                  <TouchableOpacity
                    style={[styles.confirmBtn, isSubmitting && styles.confirmBtnDisabled]}
                    onPress={() => handleConfirm(item.id)}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <Text style={styles.confirmBtnText}>Confirm Classification</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  cardContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  reasonBanner: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#fde68a',
  },
  reasonText: {
    color: '#b45309',
    fontSize: 12,
    fontWeight: '600',
  },
  expandedPanel: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#faf5ff',
  },
  panelTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryBtn: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  categoryBtnActive: {
    backgroundColor: '#e0e7ff',
    borderColor: '#6366f1',
  },
  categoryBtnText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  categoryBtnTextActive: {
    color: '#4f46e5',
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 16,
  },
  toggleTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  toggleSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  confirmBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
})
