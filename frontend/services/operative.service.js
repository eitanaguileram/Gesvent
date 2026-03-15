import api from './api';

export const getOperativeSummary  = (eventId)        => api.get(`/operative/${eventId}/summary`).then(r => r.data);
export const getIncidents         = (eventId)        => api.get(`/operative/${eventId}/incidents`).then(r => r.data.incidents);
export const createIncident       = (eventId, data)  => api.post(`/operative/${eventId}/incidents`, data).then(r => r.data.incident);
export const patchIncidentStatus  = (id, status)     => api.patch(`/operative/incidents/${id}/status`, { status });
export const deleteIncident       = (id)             => api.delete(`/operative/incidents/${id}`);
