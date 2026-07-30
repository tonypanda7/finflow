import { Platform, PermissionsAndroid, Alert } from 'react-native'
import SmsAndroid from 'react-native-get-sms-android'
import { smsAPI } from '../services/api'

export const triggerManualSmsSync = async (onComplete?: () => void) => {
  if (Platform.OS !== 'android') {
    Alert.alert('Android only', 'SMS synchronization is only available on Android devices.')
    return
  }

  try {
    let granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS)
    if (!granted) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        {
          title: 'SMS Read Permission',
          message: 'FinFlow reads your SMS inbox to automatically detect bank transactions. Nothing is stored.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny'
        }
      )
      granted = result === PermissionsAndroid.RESULTS.GRANTED
    }

    if (!granted) {
      Alert.alert('Permission Required', 'FinFlow needs SMS read permissions to import transactions.')
      return
    }

    // Show Sync Started
    Alert.alert('Sync Started', 'SMS synchronization has started in the background. We will notify you once completed.')

    const minDate = Date.now() - 90 * 24 * 60 * 60 * 1000 // Last 90 days
    SmsAndroid.list(
      JSON.stringify({ box: 'inbox', minDate, maxCount: 2000 }),
      (fail: string) => {
        Alert.alert('Sync Failed', `Could not read SMS: ${fail}`)
      },
      async (count: number, smsList: string) => {
        try {
          const messages: any[] = JSON.parse(smsList)
          const formatted = messages.map((sms: any) => ({
            smsId: String(sms._id),
            smsBody: String(sms.body),
            sender: String(sms.address),
            timeStamp: Number(sms.date)
          }))
          
          const response = await smsAPI.sync(formatted)
          const imported = response.data.success || 0
          
          Alert.alert(
            'Sync Completed',
            `SMS sync completed successfully!\nImported: ${imported} transaction${imported !== 1 ? 's' : ''}.\nDon't forget to add your cash transactions!`
          )
          if (onComplete) onComplete()
        } catch (err: any) {
          Alert.alert('Sync Failed', 'Failed to synchronize SMS with the server.')
        }
      }
    )
  } catch (err: any) {
    Alert.alert('Error', 'An unexpected error occurred during sync.')
  }
}
