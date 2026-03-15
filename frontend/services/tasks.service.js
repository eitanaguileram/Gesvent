import api from './api';

export const getTasks       = (eventId)    => api.get('/tasks', { params: eventId ? { event_id: eventId } : {} }).then(r => r.data.tasks);
export const getTask        = (id)         => api.get(`/tasks/${id}`).then(r => r.data.task);
export const createTask     = (payload)    => api.post('/tasks', payload).then(r => r.data.task);
export const updateTask     = (id, data)   => api.put(`/tasks/${id}`, data).then(r => r.data.task);
export const patchTaskStatus= (id, status) => api.patch(`/tasks/${id}/status`, { status });
export const deleteTask     = (id)         => api.delete(`/tasks/${id}`);
