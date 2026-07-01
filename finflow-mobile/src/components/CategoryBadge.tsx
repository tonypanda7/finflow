import { View, Text, StyleSheet } from 'react-native'

const CATEGORY_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  FOOD:          { color: '#92400e', bg: '#fef3c7', label: '🍔 Food'          },
  TRANSPORT:     { color: '#1e40af', bg: '#dbeafe', label: '🚗 Transport'     },
  SHOPPING:      { color: '#6b21a8', bg: '#f3e8ff', label: '🛍️ Shopping'      },
  HEALTH:        { color: '#065f46', bg: '#d1fae5', label: '💊 Health'        },
  UTILITIES:     { color: '#b45309', bg: '#ffedd5', label: '💡 Utilities'     },
  ENTERTAINMENT: { color: '#831843', bg: '#fce7f3', label: '🎬 Entertainment' },
  SALARY:        { color: '#14532d', bg: '#dcfce7', label: '💰 Salary'        },
  INVESTMENT:    { color: '#1e3a8a', bg: '#eff6ff', label: '📈 Investment'    },
  TRANSFER:      { color: '#0369a1', bg: '#e0f2fe', label: '🔄 Transfer'      },
  OTHER:         { color: '#374151', bg: '#f3f4f6', label: '📦 Other'         },
  UNIDENTIFIED:  { color: '#6b7280', bg: '#f9fafb', label: '❓ Unidentified'  },
}

interface Props {
  category: string
  size?:    'sm' | 'md'
}

export default function CategoryBadge({ category, size = 'md' }: Props) {
  const config = CATEGORY_CONFIG[category.toUpperCase()] ?? CATEGORY_CONFIG['UNIDENTIFIED']

  return (
    <View style={[
      styles.badge,
      { backgroundColor: config.bg },
      size === 'sm' && styles.sm
    ]}>
      <Text style={[
        styles.label,
        { color: config.color },
        size === 'sm' && styles.labelSm
      ]}>
        {config.label}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge:   { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, alignSelf: 'flex-start' },
  sm:      { paddingHorizontal: 7, paddingVertical: 2 },
  label:   { fontSize: 13, fontWeight: '500' },
  labelSm: { fontSize: 11 },
})
