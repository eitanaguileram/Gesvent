import api from './api';

export const getNotifications  = ()         => api.get('/notifications').then(r => r.data);
export const markRead          = (id)        => api.patch(`/notifications/${id}/read`);
export const markAllRead       = ()          => api.patch('/notifications/read-all');
export const registerPushToken = (token, platform) => api.post('/notifications/push-token', { token, platform });
export const getGuestQR        = (guestId)   => api.get(`/qr/guest/${guestId}`).then(r => r.data);
export const checkIn           = (token)     => api.post(`/qr/checkin/${token}`).then(r => r.data);
