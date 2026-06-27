import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native'
import { useAuth } from '../../hooks/useauth'

export default function SettingsScreen({ navigation }: any) {
  const { user, signOut } = useAuth()

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive', 
          onPress: async () => {
            try {
              await signOut()
            } catch (err) {
              Alert.alert('Error', 'Failed to sign out')
            }
          } 
        }
      ]
    )
  }

  // Get daily review time (fallback to 'Not Set' if empty)
  const dailyReviewTime = (user as any)?.dailyReviewTime || 'Not Set'

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Profile Info Header */}
      <View style={styles.section}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.profileDetails}>
            <Text style={styles.profileName}>{user?.name || 'User'}</Text>
            <Text style={styles.profileEmail}>{user?.email || 'email@example.com'}</Text>
          </View>
        </View>
      </View>

      {/* Account Settings Section */}
      <Text style={styles.sectionHeader}>Account Configuration</Text>
      <View style={styles.section}>
        <TouchableOpacity 
          style={styles.settingRow}
          onPress={() => navigation.navigate('SetupReviewTime')}
          activeOpacity={0.7}
        >
          <View>
            <Text style={styles.settingLabel}>Daily Review Time</Text>
            <Text style={styles.settingSub}>When you get notified to check transactions</Text>
          </View>
          <Text style={styles.settingValue}>{dailyReviewTime}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.settingRow} 
          onPress={() => navigation.navigate('LinkedEmails')}
          activeOpacity={0.7}
        >
          <View>
            <Text style={styles.settingLabel}>Linked Email Accounts</Text>
            <Text style={styles.settingSub}>Manage Gmail sync connections</Text>
          </View>
          <Text style={styles.arrow}>❯</Text>
        </TouchableOpacity>
      </View>

      {/* App Info Section */}
      <Text style={styles.sectionHeader}>About Finflow</Text>
      <View style={styles.section}>
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Version</Text>
          <Text style={styles.settingValue}>1.0.0 (Expo)</Text>
        </View>
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Classification Engine</Text>
          <Text style={styles.settingValue}>Ollama AI</Text>
        </View>
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity 
        style={styles.signOutBtn} 
        onPress={handleSignOut}
        activeOpacity={0.8}
      >
        <Text style={styles.signOutBtnText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 4,
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  profileEmail: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#ffffff',
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
  },
  settingSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  settingValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
  },
  arrow: {
    fontSize: 14,
    color: '#94a3b8',
    fontWeight: '700',
  },
  signOutBtn: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 32,
  },
  signOutBtnText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '700',
  },
})
