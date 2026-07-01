import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import AmountText from './AmountText'
import CategoryBadge from './CategoryBadge'

interface BankAccountInfo {
  bankName: string
  accountType?: string
}

interface Transaction {
  id: string
  description: string
  amount: number
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  category: string
  categorySource: 'AI' | 'MANUAL'
  dateTime: string
  note?: string
  bankAccount?: BankAccountInfo
}

interface Props {
  transaction: Transaction
  onDelete?: (id: string) => void
  onPress?: (transaction: Transaction) => void
}

export default function TransactionCard({ transaction, onDelete, onPress }: Props) {
  const formattedDate = new Date(transaction.dateTime).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const CardWrapper = onPress ? TouchableOpacity : View

  return (
    <CardWrapper 
      style={styles.card}
      {...(onPress ? { onPress: () => onPress(transaction), activeOpacity: 0.7 } : {})}
    >
      <View style={styles.topRow}>
        <View style={styles.leftContent}>
          <Text style={styles.description} numberOfLines={1}>
            {transaction.description}
          </Text>
          <Text style={styles.subtitle}>
            {transaction.bankAccount?.bankName ?? 'Unknown Account'} • {formattedDate}
          </Text>
        </View>
        <View style={styles.rightContent}>
          <AmountText 
            paise={transaction.amount} 
            type={transaction.type} 
            showSign 
            style={styles.amount}
          />
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.badgesContainer}>
          <CategoryBadge category={transaction.category} size="sm" />
          {transaction.categorySource === 'AI' && (
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>🤖 AI Classified</Text>
            </View>
          )}
        </View>

        {onDelete && (
          <TouchableOpacity 
            style={styles.deleteBtn} 
            onPress={() => onDelete(transaction.id)}
            activeOpacity={0.6}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        )}
      </View>

      {transaction.note ? (
        <View style={styles.noteContainer}>
          <Text style={styles.noteText} numberOfLines={2}>
            📝 {transaction.note}
          </Text>
        </View>
      ) : null}
    </CardWrapper>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  leftContent: {
    flex: 1,
    paddingRight: 12,
  },
  rightContent: {
    alignItems: 'flex-end',
  },
  description: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  aiBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#1e40af',
  },
  deleteBtn: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  deleteText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '600',
  },
  noteContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  noteText: {
    fontSize: 12,
    color: '#64748b',
    fontStyle: 'italic',
  },
})
