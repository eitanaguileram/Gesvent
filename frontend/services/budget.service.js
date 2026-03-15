import api from './api';
export const getBudget    = (params)  => api.get('/budget', { params }).then(r => r.data);
export const createEntry  = (data)    => api.post('/budget', data).then(r => r.data.entry);
export const updateEntry  = (id, data)=> api.put(`/budget/${id}`, data).then(r => r.data.entry);
export const deleteEntry  = (id)      => api.delete(`/budget/${id}`);
