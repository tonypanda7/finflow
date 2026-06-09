import axios from "axios";
import * as SecureStore from'expo-secure-store'

const BASE_URL = process.env.EXPO_PUBLIC_API_URL!
export interface AuthResponse {
  token: string
  user: {
    id: string
    name: string
    email: string
  }
}
export const api = axios.create({baseURL:BASE_URL,headers:{ 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' }})

api.interceptors.request.use(async (config)=>{
    const token = await SecureStore.getItemAsync('token')
    if(token){
    config.headers.Authorization= `Bearer ${token}`}
    return config
})

export const authAPI = {
    register : (name:string,email:string,password:string)=>{
        return api.post<AuthResponse>('/api/auth/register',{name,email,password})
    },
    signIn : (email:string,password:string)=>{
        return api.post<AuthResponse>('/api/auth/signin',{email,password})
    },
}

export const bankAPI = {
    getALL : ()=>
        api.get('/api/bankaccounts'),
    getOne : (id:string)=>
        api.get(`/api/bankaccounts/${id}`),
    edit:(id:string,data:object)=>
        api.put(`/api/bankaccounts/${id}`,data),
    delete:(id:string)=>
        api.delete(`/api/bankaccounts/${id}`),
}

export const transactionAPI = {
    add : (data:object)=>
        api.post('/api/transaction',data),
    getAll : (page=1)=>
        api.get(`/api/transaction?page=${page}`),
    getOne : (id:string)=>
        api.get(`/api/transaction/${id}`),
    edit : (id:string,data:object)=>
        api.put(`/api/transaction/${id}`,data),
    delete : (id:string)=>
        api.delete(`/api/transaction/${id}`),
}

export const emailAPI = {
    getAll: () =>
        api.get('/api/linked-emails'),
    setPrimary : (id: string) =>
        api.put(`/api/linked-emails/${id}/primary`),
    triggerSync: () =>
        api.post('/api/linked-emails/sync'),
}