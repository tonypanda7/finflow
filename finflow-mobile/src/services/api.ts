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
  getAll:  (page = 1)                  => api.get(`/api/transaction?page=${page}`),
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

// ─── Linked emails ────────────────────────────────────────────
export const emailAPI = {
  getAll:      ()          => api.get('/api/linked-emails'),
  setPrimary:  (id: string) => api.put(`/api/linked-emails/${id}/primary`),
  sync:        ()          => api.post('/api/linked-emails/sync'),
  triggerSync: ()          => api.post('/api/linked-emails/sync'),
}