import axios from 'axios';

export const api = axios.create({
   // Use Vite proxy in dev; relative in prod.
   baseURL: '',
});

api.interceptors.request.use((config) => {
   const token = localStorage.getItem('token');
   if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
   }
   return config;
});
