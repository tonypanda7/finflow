import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { ActivityIndicator, View } from 'react-native'
import * as Linking from 'expo-linking'
import { useAuth } from '../hooks/useauth'

import SignInScreen from '../screens/auth/SignInScreen'
import RegisterScreen from '../screens/auth/RegisterScreen'
import DashboardScreen from '../screens/dashboard/DashboardScreen'
import TransactionsScreen from '../screens/transactions/TransactionsScreen'
import AddTransactionScreen from '../screens/transactions/AddTransactionScreen'
import AccountsScreen from '../screens/accounts/AccountsScreen'
import LinkedEmailsScreen from '../screens/accounts/LinkedEmailsScreen'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

const prefix = Linking.createURL('/')

const linking = {
  prefixes: [prefix, 'finflow://'],
  config: {
    screens: {
      AppTabs: {
        screens: {
          Dashboard: 'dashboard',
        },
      },
      LinkedEmails: 'gmail-success',
      // Also route error deep links to LinkedEmails so the handler there can show the alert
      GmailError: 'gmail-error',
    },
  },
}

const AppTabs = () => (
  <Tab.Navigator screenOptions={{ headerShown: true }}>
    <Tab.Screen name="Dashboard" component={DashboardScreen} />
    <Tab.Screen name="Transactions" component={TransactionsScreen} />
    <Tab.Screen name="Accounts" component={AccountsScreen} />
  </Tab.Navigator>
)

export const Navigation = () => {
  const { token, loading } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    )
  }

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator>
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