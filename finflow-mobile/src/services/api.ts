import axios from 'axios'
import * as SecureStore from 'expo-secure-store'

const BASE_URL = process.env.EXPO_PUBLIC_API_URL!

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true'
  }
})

// Auto attach token to every request
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ─── Auth ─────────────────────────────────────────────────────
export const authAPI = {
  register: (name: string, email: string, password: string) =>
    api.post('/api/auth/register', { name, email, password }),
  signIn: (email: string, password: string) =>
    api.post('/api/auth/signin', { email, password }),
  forgotPassword: (email: string) =>
    api.post('/api/auth/forgot-password', { email }),
  googleLogin: (token: string) =>
    api.post('/api/auth/google', { token }),
}

// ─── Bank accounts ────────────────────────────────────────────
export const bankAPI = {
  getAll:  ()                         => api.get('/api/bankaccounts'),
  getOne:  (id: string)               => api.get(`/api/bankaccounts/${id}`),
  edit:    (id: string, data: object) => api.put(`/api/bankaccounts/${id}`, data),
  delete:  (id: string)               => api.delete(`/api/bankaccounts/${id}`),
}

// ─── Transactions ─────────────────────────────────────────────
export const transactionAPI = {
  getAll:  (page = 1, days?: number)   => api.get(`/api/transaction?page=${page}${days ? `&days=${days}` : ''}`),
  getOne:  (id: string)                => api.get(`/api/transaction/${id}`),
  add:     (data: object)              => api.post('/api/transaction', data),
  edit:    (id: string, data: object)  => api.put(`/api/transaction/${id}`, data),
  delete:  (id: string)                => api.delete(`/api/transaction/${id}`),
}

// ─── Review / classification ──────────────────────────────────
export const reviewAPI = {
  getQueue:    ()    => api.get('/api/transaction/review'),
  getCount:    ()    => api.get('/api/transaction/review/count'),
  correct: (id: string, category: string, applyToAll: boolean) =>
    api.post(`/api/transaction/${id}/correct`, { category, ApplyToAll: applyToAll }), // Use ApplyToAll to match backend reviewController
}

// ─── SMS Sync ─────────────────────────────────────────────────────────────────
export const smsAPI = {
  sync:      (messages: object[]) => api.post('/api/sms/sync', { messages }),
  getStatus: ()                   => api.get('/api/sms/status'),
}

// ─── Analytics ────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  daily:      (year: number, month: number, localDate?: string) => api.get(`/api/analytics/daily?year=${year}&month=${month}${localDate ? `&localDate=${localDate}` : ''}`),
  weekly:     (year: number, month: number) => api.get(`/api/analytics/weekly?year=${year}&month=${month}`),
  categories: (month?: string, period?: string, date?: string) => {
    if (month) return api.get(`/api/analytics/categories?month=${month}`)
    return api.get(`/api/analytics/categories?period=${period || 'monthly'}&date=${date || ''}`)
  },
  monthly:    ()               => api.get('/api/analytics/monthly'),
  summary:    ()               => api.get('/api/analytics/summary'),
}

// ─── Goals ────────────────────────────────────────────────────────────────────
export const goalAPI = {
  getAll:     ()                                           => api.get('/api/goals'),
  getOne:     (id: string)                                 => api.get(`/api/goals/${id}`),
  create:     (data: object)                               => api.post('/api/goals', data),
  update:     (id: string, data: object)                   => api.put(`/api/goals/${id}`, data),
  delete:     (id: string)                                 => api.delete(`/api/goals/${id}`),
  contribute: (id: string, amount: number, note?: string)  => api.post(`/api/goals/${id}/contribute`, { amount, note }),
}

// ─── Bills ────────────────────────────────────────────────────────────────────
export const billAPI = {
  getAll:    ()                                    => api.get('/api/bills'),
  calendar:  (year: number, month: number)         => api.get(`/api/bills/calendar?year=${year}&month=${month}`),
  create:    (data: object)                        => api.post('/api/bills', data),
  update:    (id: string, data: object)            => api.put(`/api/bills/${id}`, data),
  pay:       (id: string)                          => api.post(`/api/bills/${id}/pay`),
  delete:    (id: string)                          => api.delete(`/api/bills/${id}`),
}

// ─── User ─────────────────────────────────────────────────────────────────────
export const userAPI = {
  getProfile:     ()                              => api.get('/api/user/profile'),
  updateSettings: (dailyReviewTime: string|null)  => api.put('/api/user/settings', { dailyReviewTime }),
}