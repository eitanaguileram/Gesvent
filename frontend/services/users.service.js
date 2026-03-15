import api from './api';

export const getUsers      = ()         => api.get('/users').then(r => r.data.users);
export const updateRole    = (id, role) => api.patch(`/users/${id}/role`, { role }).then(r => r.data);
export const deleteAccount = ()         => api.delete('/users/me').then(r => r.data);
