import React, { useState, useEffect } from 'react'
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native'
import { bankAPI, transactionAPI } from '../../services/api'

export default function AddTransactionScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false)
  const [accounts, setAccounts] = useState([])
  const [loadingAccounts, setLoadingAccounts] = useState(true)

  // Form State
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('EXPENSE')
  const [bankAccountId, setBankAccountId] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const res = await bankAPI.getALL()
        const fetchedAccounts = res.data.acc || []
        setAccounts(fetchedAccounts)
        if (fetchedAccounts.length > 0) {
          setBankAccountId(fetchedAccounts[0].id)
        }
      } catch (err) {
        Alert.alert('Error', 'Failed to retrieve accounts list')
      } finally {
        setLoadingAccounts(false)
      }
    }
    fetchAccounts()
  }, [])

  const handleSubmit = async () => {
    const numericAmount = parseFloat(amount)
    if (!amount || isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount')
      return
    }
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter a description')
      return
    }
    if (!bankAccountId) {
      Alert.alert('Error', 'You need to select a bank account first')
      return
    }

    try {
      setLoading(true)
      
      // Convert floating value to backend integer cents (e.g., ₹10.50 => 1050)
      const amountInCents = Math.round(numericAmount * 100)

      await transactionAPI.add({
        bankAccountId,
        type,
        amount: amountInCents,
        description: description.trim(),
        dateTime: new Date().toISOString(),
        note: note.trim() || undefined
      })

      Alert.alert('Success', 'Transaction logged successfully!')
      navigation.goBack()
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to record transaction')
    } finally {
      setLoading(false)
    }
  }

  if (loadingAccounts) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.label}>Transaction Type</Text>
      <View style={styles.toggleRow}>
        {['EXPENSE', 'INCOME', 'TRANSFER'].map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.toggleBtn, type === t && styles.activeToggle]}
            onPress={() => setType(t)}
          >
            <Text style={[styles.toggleText, type === t && styles.activeToggleText]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Select Bank Account</Text>
      {accounts.length === 0 ? (
        <Text style={styles.warningText}>⚠️ No accounts found. Link your Gmail to retrieve accounts.</Text>
      ) : (
        <View style={styles.accountSelector}>
          {accounts.map((acc: any) => (
            <TouchableOpacity
              key={acc.id}
              style={[
                styles.accountOption,
                bankAccountId === acc.id && styles.selectedOption
              ]}
              onPress={() => setBankAccountId(acc.id)}
            >
              <Text style={styles.optionText}>{acc.bankName} (****{acc.accountNumber.slice(-4)})</Text>
              <Text style={styles.optionSub}>Balance: ₹{(acc.balance / 100).toFixed(2)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={styles.label}>Amount (₹)</Text>
      <TextInput
        style={styles.input}
        placeholder="0.00"
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., Grocery store, salary deposit"
        value={description}
        onChangeText={setDescription}
      />

      <Text style={styles.label}>Notes (Optional)</Text>
      <TextInput
        style={[styles.input, { height: 80 }]}
        placeholder="Add details..."
        multiline
        value={note}
        onChangeText={setNote}
      />

      <TouchableOpacity 
        style={[styles.submitBtn, accounts.length === 0 && styles.disabledBtn]} 
        onPress={handleSubmit}
        disabled={loading || accounts.length === 0}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>Save Transaction</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '700', color: '#333', marginTop: 16, marginBottom: 8 },
  toggleRow: { flexDirection: 'row', gap: 8 },
  toggleBtn: { flex: 1, padding: 12, backgroundColor: '#f0f0f0', borderRadius: 8, alignItems: 'center' },
  activeToggle: { backgroundColor: '#000' },
  toggleText: { fontSize: 13, fontWeight: '600', color: '#555' },
  activeToggleText: { color: '#fff' },
  accountSelector: { borderWidth: 1, borderColor: '#eee', borderRadius: 8, overflow: 'hidden' },
  accountOption: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fcfcfc' },
  selectedOption: { backgroundColor: '#f0f4ff', borderLeftWidth: 4, borderLeftColor: '#0066cc' },
  optionText: { fontWeight: '600', fontSize: 14 },
  optionSub: { fontSize: 12, color: '#666', marginTop: 2 },
  warningText: { color: '#c62828', fontSize: 12 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 15, backgroundColor: '#fafafa' },
  submitBtn: { backgroundColor: '#000', borderRadius: 8, padding: 16, alignItems: 'center', marginVertical: 32 },
  disabledBtn: { backgroundColor: '#aaa' },
  submitBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 }
})