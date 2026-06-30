import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { billAPI } from '../../services/api'

export default function AddBillScreen({ navigation }: any) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [frequency, setFrequency] = useState('MONTHLY')
  const [reminderDays, setReminderDays] = useState('3')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!name || !amount || !dueDate) {
      Alert.alert('Error', 'Please fill in Name, Amount, and Due Date')
      return
    }

    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid positive amount')
      return
    }

    // Convert Rupees to Paise
    const amountPaise = Math.round(parsedAmount * 100)

    // Validate due date (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(dueDate)) {
      Alert.alert('Error', 'Please enter a valid date in YYYY-MM-DD format (e.g. 2026-07-28)')
      return
    }

    const parsedReminderDays = parseInt(reminderDays)
    if (isNaN(parsedReminderDays) || parsedReminderDays < 0) {
      Alert.alert('Error', 'Please enter a valid positive number for reminder days')
      return
    }

    try {
      setLoading(true)
      await billAPI.create({
        name,
        amount: amountPaise,
        dueDate,
        frequency,
        reminderDays: parsedReminderDays,
        description: description.trim() || undefined,
      })
      Alert.alert('Success', 'Bill reminder added successfully!')
      navigation.goBack()
    } catch (err: any) {
      console.error(err)
      Alert.alert('Error', err.response?.data?.message || 'Failed to add bill reminder')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.iconDisplay}>📅</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Bill Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Electricity Bill, Rent, Netflix"
          value={name}
          onChangeText={setName}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Amount (₹) *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 1500"
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>First Due Date *</Text>
        <TextInput
          style={styles.input}
          placeholder="Format: YYYY-MM-DD (e.g. 2026-07-28)"
          value={dueDate}
          onChangeText={setDueDate}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Billing Frequency</Text>
        <View style={styles.frequencyGrid}>
          {['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map(freq => (
            <TouchableOpacity
              key={freq}
              style={[styles.freqBtn, frequency === freq && styles.freqBtnSelected]}
              onPress={() => setFrequency(freq)}
            >
              <Text style={[styles.freqText, frequency === freq && styles.freqTextSelected]}>
                {freq}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Send Reminder Days Before *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 3"
          value={reminderDays}
          onChangeText={setReminderDays}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Description (Optional)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="e.g. Shared apartment rent"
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
          <Text style={styles.submitBtnText}>Add Bill Reminder</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 20, paddingBottom: 40 },
  iconDisplay: { fontSize: 64, textAlign: 'center', marginVertical: 20 },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 8 },
  input: { borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 12, padding: 12, fontSize: 15, color: '#0f172a', backgroundColor: '#f8fafc' },
  textArea: { height: 80, textAlignVertical: 'top' },
  frequencyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  freqBtn: { flex: 1, minWidth: 70, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#e2e8f0', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  freqBtnSelected: { borderColor: '#6366f1', backgroundColor: '#f5f3ff' },
  freqText: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  freqTextSelected: { color: '#6366f1' },
  submitBtn: { backgroundColor: '#0f172a', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 12 },
  submitBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
})
