import React, { useState, useEffect } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { ActivityIndicator, View, Text, StyleSheet } from 'react-native'
import * as Linking from 'expo-linking'
import { useAuth } from '../hooks/useauth'
import { reviewAPI } from '../services/api'
import { connectSocket, getSocket } from '../services/Socket'

import SignInScreen from '../screens/auth/SignInScreen'
import RegisterScreen from '../screens/auth/RegisterScreen'
import DashboardScreen from '../screens/dashboard/DashboardScreen'
import TransactionsScreen from '../screens/transactions/TransactionsScreen'
import AddTransactionScreen from '../screens/transactions/AddTransactionScreen'
import AccountsScreen from '../screens/accounts/AccountsScreen'
import LinkedEmailsScreen from '../screens/accounts/LinkedEmailsScreen'
import ReviewScreen from '../screens/review/ReviewScreen'
import SettingsScreen from '../screens/settings/SettingsScreen'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

const prefix = Linking.createURL('/')

const linking: any = {
  prefixes: [prefix, 'finflow://'],
  config: {
    screens: {
      AppTabs: {
        screens: {
          Dashboard: 'dashboard',
        },
      },
      LinkedEmails: 'gmail-success',
      GmailError: 'gmail-error',
    },
  },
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

    // Listen to sync_complete or new_transaction to update count in real-time
    connectSocket().then(socket => {
      socket.on('sync_complete', fetchReviewCount)
      socket.on('new_transaction', fetchReviewCount)
    }).catch(err => {
      console.log('Failed to connect socket in navigation:', err)
    })

    return () => {
      const socket = getSocket()
      socket?.off('sync_complete', fetchReviewCount)
      socket?.off('new_transaction', fetchReviewCount)
    }
  }, [])

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        headerStyle: {
          backgroundColor: '#ffffff',
          borderBottomWidth: 1,
          borderBottomColor: '#f1f5f9',
        },
        headerTitleStyle: {
          color: '#0f172a',
          fontWeight: '700',
          fontSize: 18,
        },
        tabBarIcon: ({ focused }) => {
          let icon = ''
          if (route.name === 'Dashboard') icon = focused ? '📊' : '📈'
          else if (route.name === 'Transactions') icon = focused ? '💸' : '💵'
          else if (route.name === 'Accounts') icon = focused ? '🏦' : '💳'
          else if (route.name === 'Review') icon = focused ? '🧠' : '💡'
          else if (route.name === 'Settings') icon = focused ? '⚙️' : '🔧'
          return <Text style={{ fontSize: 20 }}>{focused ? icon : icon}</Text>
        },
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        }
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen} 
        options={{ title: 'Overview' }}
      />
      <Tab.Screen 
        name="Transactions" 
        component={TransactionsScreen} 
        options={{ title: 'Activity' }}
      />
      <Tab.Screen 
        name="Accounts" 
        component={AccountsScreen} 
        options={{ title: 'Accounts' }}
      />
      <Tab.Screen 
        name="Review" 
        component={ReviewScreen} 
        options={{ 
          title: 'AI Review',
          tabBarBadge: reviewCount > 0 ? reviewCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#ef4444',
            color: '#ffffff',
            fontSize: 10,
            fontWeight: '700',
          }
        }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen} 
        options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  )
}

export const Navigation = () => {
  const { token, loading } = useAuth()

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    )
  }

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#ffffff',
          },
          headerTitleStyle: {
            color: '#0f172a',
            fontWeight: '700',
          },
          headerTintColor: '#6366f1',
        }}
      >
        {token ? (
          <>
            <Stack.Screen name="AppTabs" component={AppTabs} options={{ headerShown: false }} />
            <Stack.Screen name="AddTransaction" component={AddTransactionScreen} options={{ title: 'Add Transaction' }} />
            <Stack.Screen name="LinkedEmails" component={LinkedEmailsScreen} options={{ title: 'Linked Emails' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="SignIn" component={SignInScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
})