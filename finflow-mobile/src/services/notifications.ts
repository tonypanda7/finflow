import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

// Configure how notifications behave when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  } as any),
})

// Set up Android notification channel (required for background notifications on Android 8.0+)
const setupNotificationChannel = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily-reviews-v2', {
      name: 'Daily Reviews',
      description: 'Notifications for daily transaction reviews',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500, 250, 500, 250, 500, 250, 500], // Intense vibration
      lightColor: '#FF231F7A',
      showBadge: true,
    })
  }

  // Register interactive notification action buttons
  await Notifications.setNotificationCategoryAsync('daily-reviews-category', [
    {
      identifier: 'add-cash',
      buttonTitle: '💸 Add Cash Txn',
      options: { opensAppToForeground: true },
    },
    {
      identifier: 'review-now',
      buttonTitle: '🔍 Review SMS',
      options: { opensAppToForeground: true },
    },
  ])
}

export const requestNotificationPermission = async () => {
  if (Platform.OS === 'web') return false
  const { status: existingStatus } = await Notifications.getPermissionsAsync()
  let finalStatus = existingStatus
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }
  return finalStatus === 'granted'
}

export const scheduleDailyReviewNotification = async (reviewTime: string | null) => {
  try {
    // 1. Cancel all existing review notifications to prevent duplicates
    await Notifications.cancelAllScheduledNotificationsAsync()

    if (!reviewTime) return

    // 2. Parse time "HH:MM"
    const [hour, minute] = reviewTime.split(':').map(Number)
    if (isNaN(hour) || isNaN(minute)) return

    // 3. Request permissions first
    const hasPermission = await requestNotificationPermission()
    if (!hasPermission) {
      console.log('[Notifications] Permission not granted for local notifications')
      return
    }

    // 4. Configure Android channel
    await setupNotificationChannel()

    // 5. Schedule daily notification on OS level
    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: '⏰ Daily Review Reminder',
        body: "It's time for your daily review. Don't forget to add any cash transactions you made today!",
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        channelId: 'daily-reviews-v2', // Link to the high-importance channel
        categoryIdentifier: 'daily-reviews-category', // Link to interactive buttons
      } as any,
      trigger: {
        type: 'daily',
        hour,
        minute,
        channelId: 'daily-reviews-v2',
      } as any,
    })
    
    console.log('[Notifications] Scheduled daily notification:', identifier, `at ${hour}:${minute}`)
  } catch (err) {
    console.log('[Notifications] Scheduling failed:', err)
  }
}

