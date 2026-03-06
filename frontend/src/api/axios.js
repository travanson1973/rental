import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

// Tự động gắn token vào mọi request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('rental_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    // Token hết hạn -> tự redirect về login
    if (err.response?.status === 401) {
      localStorage.removeItem('rental_token')
      localStorage.removeItem('rental_user')
      window.location.href = '/login'
    }
    const msg = err.response?.data?.error || 'Có lỗi xảy ra'
    return Promise.reject(new Error(msg))
  }
)

export default api
