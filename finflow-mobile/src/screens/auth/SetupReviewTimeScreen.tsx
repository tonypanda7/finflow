import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator
} from 'react-native'
import { userAPI } from '../../services/api'

const TIME_OPTIONS = [
  { label: 'Morning',   time: '09:00', icon: '🌅', desc: '9:00 AM' },
  { label: 'Afternoon', time: '14:00', icon: '☀️',  desc: '2:00 PM' },
  { label: 'Evening',   time: '20:00', icon: '🌆', desc: '8:00 PM' },
  { label: 'Night',     time: '22:00', icon: '🌙', desc: '10:00 PM' },
]

export default function SetupReviewTimeScreen({ navigation }: any) {
  const [selected, setSelected] = useState<string | null>(null)
  const [loading,  setLoading]  = useState(false)

  const handleContinue = async () => {
    try {
      setLoading(true)
      if (selected) {
        await userAPI.updateSettings(selected)
      }
      // Navigate to main app — navigation handles the switch automatically
      navigation.replace('AppTabs')
    } catch {
      Alert.alert('Error', 'Could not save preference. You can set it later in Settings.')
      navigation.replace('AppTabs')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.emoji}>⏰</Text>
      <Text style={styles.title}>When should we remind you to review transactions?</Text>
      <Text style={styles.subtitle}>
        Every day at your chosen time, we'll notify you to review and categorize uncategorized transactions.
      </Text>

      <View style={styles.options}>
        {TIME_OPTIONS.map(opt => (
          <TouchableOpacity
            key={opt.time}
            style={[styles.option, selected === opt.time && styles.optionSelected]}
            onPress={() => setSelected(opt.time)}
          >
            <Text style={styles.optionIcon}>{opt.icon}</Text>
            <View style={styles.optionText}>
              <Text style={[styles.optionLabel, selected === opt.time && styles.optionLabelSelected]}>
                {opt.label}
              </Text>
              <Text style={styles.optionDesc}>{opt.desc}</Text>
            </View>
            {selected === opt.time && <Text style={styles.check}>✓</Text>}
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.btn, !selected && styles.btnSecondary]}
        onPress={handleContinue}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.btnText}>{selected ? 'Save & Continue' : 'Skip for now'}</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container:           { flexGrow: 1, padding: 24, justifyContent: 'center', backgroundColor: '#f8fafc' },
  emoji:               { fontSize: 48, textAlign: 'center', marginBottom: 16 },
  title:               { fontSize: 22, fontWeight: '700', color: '#0f172a', textAlign: 'center', marginBottom: 8 },
  subtitle:            { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 20, marginBottom: 32 },
  options:             { gap: 12, marginBottom: 32 },
  option:              { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 16, borderWidth: 1.5, borderColor: '#e2e8f0' },
  optionSelected:      { borderColor: '#6366f1', backgroundColor: '#f5f3ff' },
  optionIcon:          { fontSize: 28, marginRight: 14 },
  optionText:          { flex: 1 },
  optionLabel:         { fontSize: 15, fontWeight: '600', color: '#334155' },
  optionLabelSelected: { color: '#6366f1' },
  optionDesc:          { fontSize: 13, color: '#94a3b8', marginTop: 2 },
  check:               { fontSize: 18, color: '#6366f1' },
  btn:                 { backgroundColor: '#0f172a', borderRadius: 12, padding: 16, alignItems: 'center' },
  btnSecondary:        { backgroundColor: '#94a3b8' },
  btnText:             { color: '#fff', fontWeight: '600', fontSize: 16 },
})
