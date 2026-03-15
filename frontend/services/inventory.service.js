import api from './api';
export const getItems    = ()         => api.get('/inventory').then(r => r.data.items);
export const getItem     = (id)       => api.get(`/inventory/${id}`).then(r => r.data.item);
export const createItem  = (data)     => api.post('/inventory', data).then(r => r.data.item);
export const updateItem  = (id, data) => api.put(`/inventory/${id}`, data).then(r => r.data.item);
export const deleteItem  = (id)       => api.delete(`/inventory/${id}`);
export const assignItem  = (id, data) => api.post(`/inventory/${id}/assign`, data);
