import React, { useState, useEffect } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { ActivityIndicator, View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Linking from 'expo-linking'
import { Home, ReceiptText, LayoutGrid, Settings as SettingsIcon } from 'lucide-react-native'
import { useAuth } from '../hooks/useauth'
import { useTheme } from '../theme/ThemeContext'
import { fonts } from '../theme/color'
import { reviewAPI } from '../services/api'
import { connectSocket, getSocket } from '../services/Socket'

import SignInScreen from '../screens/auth/SignInScreen'
import RegisterScreen from '../screens/auth/RegisterScreen'
import DashboardScreen from '../screens/dashboard/DashboardScreen'
import TransactionsScreen from '../screens/transactions/TransactionsScreen'
import AddTransactionScreen from '../screens/transactions/AddTransactionScreen'
import AccountsScreen from '../screens/accounts/AccountsScreen'
import SmsPermissionScreen from '../screens/accounts/smsPermissionScreen'
import ReviewScreen from '../screens/review/ReviewScreen'
import SettingsScreen from '../screens/settings/SettingsScreen'
import SetupReviewTimeScreen from '../screens/auth/SetupReviewTimeScreen'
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

  const fetchReviewCount = async () => {
    try {
      const res = await reviewAPI.getCount()
      setReviewCount(res.data.transactionsCount || 0)
    } catch (err) {
      console.log('Error fetching review count in navbar:', err)
    }
  }

  useEffect(() => {
    fetchReviewCount()
    connectSocket().then(socket => {
      socket.on('sync_complete', fetchReviewCount)
      socket.on('new_transaction', fetchReviewCount)
    }).catch(err => console.log('Failed to connect socket in navigation:', err))
    return () => {
      const socket = getSocket()
      socket?.off('sync_complete', fetchReviewCount)
      socket?.off('new_transaction', fetchReviewCount)
    }
  }, [])

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <CustomTabBar {...props} reviewCount={reviewCount} />}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Budget" component={BudgetScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  )
}

export const Navigation = () => {
  const { token, loading } = useAuth()
  const { colors, dark } = useTheme()

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#e8384f" />
      </View>
    )
  }

  return (
    <NavigationContainer linking={linking}>
      <StatusBar
        barStyle={dark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
        translucent={false}
      />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTitleStyle: { color: colors.foreground, fontFamily: fonts.bodyBold },
          headerTintColor: '#e8384f',
        }}
      >
        {token ? (
          <>
            <Stack.Screen name="AppTabs" component={AppTabs} options={{ headerShown: false }} />
            <Stack.Screen name="AddTransaction" component={AddTransactionScreen} options={{ title: 'Add Transaction' }} />
            <Stack.Screen name="SmsSync" component={SmsPermissionScreen} options={{ title: 'SMS Sync' }} />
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
})