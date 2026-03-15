import api from './api';

export const getGuests      = (params)     => api.get('/guests', { params }).then(r => r.data);
export const getGuest       = (id)         => api.get(`/guests/${id}`).then(r => r.data.guest);
export const createGuest    = (payload)    => api.post('/guests', payload).then(r => r.data.guest);
export const updateGuest    = (id, data)   => api.put(`/guests/${id}`, data).then(r => r.data.guest);
export const patchGuestStatus = (id, status) => api.patch(`/guests/${id}/status`, { status });
export const deleteGuest    = (id)         => api.delete(`/guests/${id}`);
