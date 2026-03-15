import api from './api';

export const getEvents    = ()         => api.get('/events').then(r => r.data.events);
export const getEvent     = (id)       => api.get(`/events/${id}`).then(r => r.data.event);
export const createEvent  = (payload)  => api.post('/events', payload).then(r => r.data.event);
export const updateEvent  = (id, data) => api.put(`/events/${id}`, data).then(r => r.data.event);
export const deleteEvent  = (id)       => api.delete(`/events/${id}`);
