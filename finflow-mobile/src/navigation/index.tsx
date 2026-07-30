import React, { useState, useEffect } from 'react'
import { NavigationContainer, DefaultTheme, DarkTheme, useNavigation } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { ActivityIndicator, View, Text, StyleSheet, TouchableOpacity, StatusBar, Platform, PermissionsAndroid, Alert, AppState } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Linking from 'expo-linking'
import * as SecureStore from 'expo-secure-store'
import { Home, ReceiptText, LayoutGrid, Settings as SettingsIcon } from 'lucide-react-native'
import { useAuth } from '../hooks/useauth'
import { useTheme } from '../theme/ThemeContext'
import { fonts } from '../theme/color'
import { reviewAPI, smsAPI } from '../services/api'
import SmsAndroid from 'react-native-get-sms-android'
import { connectSocket, getSocket } from '../services/Socket'
import * as Notifications from 'expo-notifications'
import { scheduleDailyReviewNotification } from '../services/notifications'

import SignInScreen from '../screens/auth/SignInScreen'
import RegisterScreen from '../screens/auth/RegisterScreen'
import DashboardScreen from '../screens/dashboard/DashboardScreen'
import TransactionsScreen from '../screens/transactions/TransactionsScreen'
import AddTransactionScreen from '../screens/transactions/AddTransactionScreen'
import AccountsScreen from '../screens/accounts/AccountsScreen'
import ReviewScreen from '../screens/review/ReviewScreen'
import SettingsScreen from '../screens/settings/SettingsScreen'
import SetupReviewTimeScreen from '../screens/auth/SetupReviewTimeScreen'
import IntroScreen from '../screens/auth/IntroScreen'
import GoalDetailScreen from '../screens/goals/GoalDetailScreen'
import AddGoalScreen from '../screens/goals/AddGoalScreen'
import BudgetScreen from '../screens/budget/BudgetScreen'
import AddBillScreen from '../screens/bills/AddBillScreen'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()
const prefix = Linking.createURL('/')

const linking: any = {
  prefixes: [prefix, 'finflow://'],
  config: { screens: { AppTabs: { screens: { Dashboard: 'dashboard' } } } },
}

const TAB_ITEMS = [
  { name: 'Dashboard', label: 'Home', icon: Home },
  { name: 'Transactions', label: 'Transactions', icon: ReceiptText },
  { name: 'Budget', label: 'Budget', icon: LayoutGrid },
  { name: 'Settings', label: 'Settings', icon: SettingsIcon },
]

function CustomTabBar({ state, navigation, reviewCount }: any) {
  const { dark } = useTheme()
  const insets = useSafeAreaInsets()
  const barBg = dark ? '#5d5959f8' : '#111111'
  const activePillBg = dark ? '#111111' : '#FFFFFF'
  const activeText = dark ? '#FFFFFF' : '#0D0D0D'
  const inactiveIcon = dark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.6)'

  return (
    <View style={[styles.tabBarWrap, { bottom: Math.max(12, insets.bottom + 6) }]}>
      <View style={[styles.tabBar, { backgroundColor: barBg }]}>
        {state.routes.map((route: any, index: number) => {
          const item = TAB_ITEMS.find(t => t.name === route.name)
          if (!item) return null
          const focused = state.index === index
          const Icon = item.icon
          return (
            <TouchableOpacity
              key={route.key}
              onPress={() => navigation.navigate(route.name)}
              activeOpacity={0.8}
              style={[styles.tabBtn, focused && { backgroundColor: activePillBg }]}
            >
              <View>
                <Icon size={15} strokeWidth={focused ? 2 : 2.3} color={focused ? activeText : inactiveIcon} />
                {item.name === 'Settings' && reviewCount > 0 && <View style={styles.dot} />}
              </View>
              {focused && <Text style={[styles.tabLabel, { color: activeText }]}>{item.label}</Text>}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

const AppTabs = () => {
  const [reviewCount, setReviewCount] = useState(0)
  const { user } = useAuth()
  const { colors } = useTheme()
  const navigation = useNavigation<any>()
  const [toast, setToast] = useState<{ visible: boolean; message: string; type: 'sync' | 'complete' | 'reminder' }>({ visible: false, message: '', type: 'sync' })

  const fetchReviewCount = async () => {
    try {
      const res = await reviewAPI.getCount()
      setReviewCount(res.data.transactionsCount || 0)
    } catch (err) {
      console.log('Error fetching review count in navbar:', err)
    }
  }

  const showToast = (message: string, type: 'sync' | 'complete' | 'reminder') => {
    setToast({ visible: true, message, type })
    if (type !== 'sync') {
      setTimeout(() => {
        setToast(prev => ({ ...prev, visible: false }))
      }, 6000)
    }
  }

  const autoSyncSms = async () => {
    if (Platform.OS !== 'android') return
    try {
      const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS)
      if (!granted) return

      // Read last 7 days of SMS for auto-sync
      const minDate = Date.now() - 7 * 24 * 60 * 60 * 1000
      await new Promise<void>((resolve) => {
        SmsAndroid.list(
          JSON.stringify({ box: 'inbox', minDate, maxCount: 500 }),
          (fail: string) => {
            console.log('[AutoSync] SMS read failed:', fail)
            resolve()
          },
          async (count: number, smsList: string) => {
            try {
              const messages = JSON.parse(smsList)
              const formatted = messages.map((sms: any) => ({
                smsId: String(sms._id),
                smsBody: String(sms.body),
                sender: String(sms.address),
                timeStamp: Number(sms.date)
              }))
              await smsAPI.sync(formatted)
              console.log('[AutoSync] SMS successfully synced automatically')
            } catch (err) {
              console.log('[AutoSync] API sync failed:', err)
            } finally {
              resolve()
            }
          }
        )
      })
    } catch (err) {
      console.log('[AutoSync] error:', err)
    }
  }

  const checkAndRunDailySync = async () => {
    try {
      const reviewTime = (user as any)?.dailyReviewTime
      if (!reviewTime) return

      const [revH, revM] = reviewTime.split(':').map(Number)
      if (isNaN(revH) || isNaN(revM)) return

      const now = new Date()
      const todayStr = now.toISOString().split('T')[0]

      const lastSyncDate = await SecureStore.getItemAsync('last_daily_sync_date')
      if (lastSyncDate === todayStr) return

      const currentH = now.getHours()
      const currentM = now.getMinutes()

      if (currentH > revH || (currentH === revH && currentM >= revM)) {
        // Prevent concurrent triggers by setting date key first
        await SecureStore.setItemAsync('last_daily_sync_date', todayStr)
        showToast('Auto-syncing bank SMS...', 'sync')
        await autoSyncSms()
        await fetchReviewCount()
        showToast('Daily SMS sync completed. Don\'t forget to add cash transactions!', 'reminder')
      }
    } catch (err) {
      console.log('[DailySyncCheck] failed:', err)
    }
  }

  useEffect(() => {
    fetchReviewCount()
    checkAndRunDailySync()

    if (user?.dailyReviewTime) {
      scheduleDailyReviewNotification(user.dailyReviewTime)
    }

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkAndRunDailySync()
      }
    })

    let activeSocket: any = null

    const handleReviewReminder = async () => {
      const todayStr = new Date().toISOString().split('T')[0]
      await SecureStore.setItemAsync('last_daily_sync_date', todayStr)
      showToast('Auto-syncing bank SMS...', 'sync')
      await autoSyncSms()
      await fetchReviewCount()
      showToast('Daily SMS sync completed. Don\'t forget to add cash transactions!', 'reminder')
    }

    connectSocket().then(socket => {
      activeSocket = socket
      socket.on('sync_complete', fetchReviewCount)
      socket.on('new_transaction', fetchReviewCount)
      socket.on('review_reminder', handleReviewReminder)
    }).catch(err => console.log('Failed to connect socket in navigation:', err))

    // Handle interactive notification actions (Add Cash or Review SMS)
    const notificationSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      const actionIdentifier = response.actionIdentifier
      if (actionIdentifier === 'add-cash') {
        navigation.navigate('AddTransaction', { useCashAccount: true, prefillType: 'EXPENSE', prefillCategory: 'OTHER' })
      } else if (actionIdentifier === 'review-now') {
        navigation.navigate('Review')
      }
    })

    return () => {
      subscription.remove()
      notificationSubscription.remove()
      if (activeSocket) {
        activeSocket.off('sync_complete', fetchReviewCount)
        activeSocket.off('new_transaction', fetchReviewCount)
        activeSocket.off('review_reminder', handleReviewReminder)
      }
    }
  }, [user])

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <CustomTabBar {...props} reviewCount={reviewCount} />}>
        <Tab.Screen name="Dashboard" component={DashboardScreen} />
        <Tab.Screen name="Transactions" component={TransactionsScreen} />
        <Tab.Screen name="Budget" component={BudgetScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>

      {toast.visible && (
        <View style={[styles.floatingToast, { backgroundColor: colors.foreground === '#0A0A0A' ? '#1A1A1A' : '#FAFAFA', borderColor: colors.border }]}>
          <Text style={[styles.toastText, { color: colors.foreground === '#0A0A0A' ? '#FFFFFF' : '#0D0D0D', fontFamily: fonts.bodySemi }]}>
            {toast.type === 'sync' ? '🔄' : toast.type === 'complete' ? '✅' : '⏰'} {toast.message}
          </Text>
          {toast.type === 'reminder' && (
            <TouchableOpacity
              onPress={() => {
                setToast(prev => ({ ...prev, visible: false }))
                navigation.navigate('Settings')
              }}
              style={styles.toastActionBtn}
            >
              <Text style={{ color: colors.foreground === '#0A0A0A' ? '#FAFAFA' : '#0A0A0A', fontFamily: fonts.bodyBold, fontSize: 11 }}>Review</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  )
}

export const Navigation = () => {
  const { token, loading, user } = useAuth()
  const { colors, dark } = useTheme()
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null)

  useEffect(() => {
    const checkOnboarding = async () => {
      if (!user?.id) {
        setHasSeenOnboarding(true)
        return
      }
      try {
        const userSeen = await SecureStore.getItemAsync(`hasSeenOnboarding_${user.id}`)
        if (userSeen === 'false') {
          setHasSeenOnboarding(false)
        } else {
          setHasSeenOnboarding(true)
        }
      } catch (err) {
        setHasSeenOnboarding(true)
      }
    }
    if (token && user) {
      checkOnboarding()
    } else {
      setHasSeenOnboarding(null)
    }
  }, [token, user])

  const navTheme = {
    ...dark ? DarkTheme : DefaultTheme,
    colors: {
      ...dark ? DarkTheme.colors : DefaultTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
    },
  }

  if (loading || (token && hasSeenOnboarding === null)) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#e8384f" />
      </View>
    )
  }

  return (
    <NavigationContainer linking={linking} theme={navTheme}>
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent={true}
      />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTitleStyle: { color: colors.foreground, fontFamily: fonts.bodyBold },
          headerTintColor: '#e8384f',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {token ? (
          <>
            {!hasSeenOnboarding ? (
              <Stack.Screen name="Intro" component={IntroScreen} options={{ headerShown: false }} />
            ) : null}
            <Stack.Screen name="AppTabs" component={AppTabs} options={{ headerShown: false }} />
            {hasSeenOnboarding ? (
              <Stack.Screen name="Intro" component={IntroScreen} options={{ headerShown: false }} />
            ) : null}
            <Stack.Screen name="AddTransaction" component={AddTransactionScreen} options={{ title: 'Add Transaction' }} />
            <Stack.Screen name="SetupReviewTime" component={SetupReviewTimeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="GoalDetail" component={GoalDetailScreen} options={{ title: 'Goal' }} />
            <Stack.Screen name="AddGoal" component={AddGoalScreen} options={{ title: 'New Goal' }} />
            <Stack.Screen name="AddBill" component={AddBillScreen} options={{ title: 'New Bill' }} />
            <Stack.Screen name="Accounts" component={AccountsScreen} options={{ title: 'Accounts' }} />
            <Stack.Screen name="Review" component={ReviewScreen} options={{ headerShown: false }} />
          </>
        ) : (
          <>
            <Stack.Screen name="SignIn" component={SignInScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
            <Stack.Screen name="SetupReviewTime" component={SetupReviewTimeScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabBarWrap: { position: 'absolute', left: 12, right: 12 },
  tabBar: { flexDirection: 'row', borderRadius: 20, padding: 6, gap: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8 },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 14 },
  tabLabel: { fontSize: 11, fontFamily: fonts.bodySemi },
  dot: { position: 'absolute', top: -3, right: -5, width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#e8384f' },
  floatingToast: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 9999,
  },
  toastText: { fontSize: 12, flex: 1 },
  toastActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(128,128,128,0.2)',
    marginLeft: 10,
  },
})