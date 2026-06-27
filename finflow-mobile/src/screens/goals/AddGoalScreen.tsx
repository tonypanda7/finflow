import React, { useState } from 'react'
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { goalAPI } from '../../services/api'

export default function AddGoalScreen({ navigation }: any) {
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [emoji, setEmoji] = useState('🎯')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!name || !targetAmount) {
      Alert.alert('Error', 'Please fill in the Name and Target Amount fields')
      return
    }

    const parsedAmount = parseFloat(targetAmount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid positive number for the target amount')
      return
    }

    // Convert Rupees to Paise (multiply by 100)
    const targetPaise = Math.round(parsedAmount * 100)

    let parsedDeadline: string | undefined = undefined
    if (deadline.trim()) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/
      if (!dateRegex.test(deadline)) {
        Alert.alert('Error', 'Please enter a valid date in YYYY-MM-DD format (e.g. 2026-12-31)')
        return
      }
      parsedDeadline = deadline
    }

    try {
      setLoading(true)
      await goalAPI.create({
        name,
        targetAmount: targetPaise,
        emoji,
        description: description.trim() || undefined,
        deadline: parsedDeadline
      })
      Alert.alert('Success', 'Goal created successfully!')
      navigation.goBack()
    } catch (err: any) {
      console.error(err)
      Alert.alert('Error', err.response?.data?.message || 'Failed to create goal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.emojiDisplay}>{emoji}</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Select Emoji</Text>
        <View style={styles.emojiGrid}>
          {['🎯', '🚗', '✈️', '🏠', '💍', '💻', '🎓', '🏥', '🏖️', '💰'].map(em => (
            <TouchableOpacity
              key={em}
              style={[styles.emojiBtn, emoji === em && styles.emojiBtnSelected]}
              onPress={() => setEmoji(em)}
            >
              <Text style={styles.emojiText}>{em}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Goal Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. New Laptop, Vacation to Goa"
          value={name}
          onChangeText={setName}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Target Amount (₹) *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 50000"
          value={targetAmount}
          onChangeText={setTargetAmount}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Deadline Date (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Format: YYYY-MM-DD (e.g. 2026-12-31)"
          value={deadline}
          onChangeText={setDeadline}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Description (Optional)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="e.g. Saving for Apple MacBook Pro 16-inch"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />
      </View>

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.submitBtnText}>Create Goal</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  emojiDisplay: {
    fontSize: 64,
    textAlign: 'center',
    marginVertical: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  emojiBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  emojiBtnSelected: {
    borderColor: '#6366f1',
    backgroundColor: '#f5f3ff',
  },
  emojiText: {
    fontSize: 20,
  },
  submitBtn: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
})
