import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({ baseURL: API_BASE });

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('xeno_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('xeno_token');
      localStorage.removeItem('xeno_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then(r => r.data),
  register: (name: string, email: string, password: string) =>
    api.post('/auth/register', { name, email, password }).then(r => r.data),
  me: () => api.get('/auth/me').then(r => r.data),
};

// ─── Customers ────────────────────────────────────────────────────────────────
export const customerAPI = {
  list: (params?: Record<string, string | number>) =>
    api.get('/customers', { params }).then(r => r.data),
  stats: () => api.get('/customers/stats').then(r => r.data),
  get: (id: string) => api.get(`/customers/${id}`).then(r => r.data),
  create: (data: Record<string, unknown>) =>
    api.post('/customers', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/customers/${id}`, data).then(r => r.data),
  delete: (id:string)=>

api.delete(`/customers/${id}`)

.then(r=>r.data)
};

// ─── Segments ─────────────────────────────────────────────────────────────────
export const segmentAPI = {
  list: () => api.get('/segments').then(r => r.data),
  get: (id: string) => api.get(`/segments/${id}`).then(r => r.data),
  create: (data: Record<string, unknown>) =>
    api.post('/segments', data).then(r => r.data),
  preview: (rules: unknown) =>
    api.post('/segments/preview', { rules }).then(r => r.data),
  delete: (id: string) => api.delete(`/segments/${id}`).then(r => r.data),
  getInsights:

(id:string)=>

api.get(`/segments/${id}/insights`

)
};

// ─── Campaigns ────────────────────────────────────────────────────────────────
export const campaignAPI = {
  list: () =>
    api.get('/campaigns').then(r => r.data),

  stats: () =>
    api.get('/campaigns/stats').then(r => r.data),

  get: (id: string) =>
    api.get(`/campaigns/${id}`).then(r => r.data),

  create: (data: Record<string, unknown>) =>
    api.post('/campaigns', data).then(r => r.data),

  launch: (id: string) =>
    api.post(`/campaigns/${id}/launch`).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/campaigns/${id}`).then(r => r.data),

  update:(id:string, data:Record<string,unknown>)=>
    api.put(`/campaigns/${id}`,data).then(r=>r.data)
};

export const orderAPI = {

list: () =>

api.get('/orders')

.then(r=>r.data),

get: (id:string)=>

api.get(`/orders/${id}`)

.then(r=>r.data),

create:(data:any)=>

api.post('/orders',data)

.then(r=>r.data),

stats:()=>

api.get('/orders/stats')

.then(r=>r.data)

};

// ─── AI ───────────────────────────────────────────────────────────────────────
export const aiAPI = {
  generateCopy: (data: Record<string, string>) =>
    api.post('/ai/campaign-copy', data).then(r => r.data),
  generateSegmentName: (rules: unknown) =>
    api.post('/ai/segment-name', { rules }).then(r => r.data),
  nextBestAction: (customerId: string) =>
    api.get(`/ai/next-best-action/${customerId}`).then(r => r.data),
  nlToSegment: (query: string) =>
    api.post('/ai/nl-to-segment', { query }).then(r => r.data),
  churnInsight: () => api.get('/ai/churn-insight').then(r => r.data),
};

// ─── Activity ─────────────────────────────────────────────────────────────────
export const activityAPI = {
  list: () => api.get('/activity').then(r => r.data),
};

export default api;
