import api from './api';
export const getProviders   = (params)  => api.get('/providers', { params }).then(r => r.data.providers);
export const getProvider    = (id)      => api.get(`/providers/${id}`).then(r => r.data.provider);
export const createProvider = (data)    => api.post('/providers', data).then(r => r.data.provider);
export const updateProvider = (id, data)=> api.put(`/providers/${id}`, data).then(r => r.data.provider);
export const deleteProvider = (id)      => api.delete(`/providers/${id}`);
