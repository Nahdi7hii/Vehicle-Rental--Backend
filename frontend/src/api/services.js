// Thin wrappers around the REST API. Each returns the response body:
// { success, message, data, pagination? }
import api from './axios';

const body = (promise) => promise.then((res) => res.data);

export const authApi = {
  register: (payload) => body(api.post('/auth/register', payload)),
  login: (payload) => body(api.post('/auth/login', payload)),
  me: () => body(api.get('/auth/me')),
  changePassword: (payload) => body(api.put('/auth/change-password', payload)),
};

export const vehicleApi = {
  list: (params) => body(api.get('/vehicles', { params })),
  stats: () => body(api.get('/vehicles/stats')),
  get: (id) => body(api.get(`/vehicles/${id}`)),
  availability: (id, params) => body(api.get(`/vehicles/${id}/availability`, { params })),
  create: (payload) => body(api.post('/vehicles', payload)),
  update: (id, payload) => body(api.put(`/vehicles/${id}`, payload)),
  remove: (id) => body(api.delete(`/vehicles/${id}`)),
};

export const categoryApi = {
  list: () => body(api.get('/categories')),
  get: (id) => body(api.get(`/categories/${id}`)),
  create: (payload) => body(api.post('/categories', payload)),
  update: (id, payload) => body(api.put(`/categories/${id}`, payload)),
  remove: (id) => body(api.delete(`/categories/${id}`)),
};

export const customerApi = {
  list: (params) => body(api.get('/customers', { params })),
  get: (id) => body(api.get(`/customers/${id}`)),
  update: (id, payload) => body(api.put(`/customers/${id}`, payload)),
  remove: (id) => body(api.delete(`/customers/${id}`)),
};

export const bookingApi = {
  create: (payload) => body(api.post('/bookings', payload)),
  list: (params) => body(api.get('/bookings', { params })),
  get: (id) => body(api.get(`/bookings/${id}`)),
  mine: (params) => body(api.get('/bookings/my-bookings', { params })),
  cancel: (id, reason) => body(api.put(`/bookings/${id}/cancel`, { reason })),
  updateStatus: (id, status) => body(api.put(`/bookings/${id}/status`, { status })),
  checkAvailability: (params) => body(api.get('/bookings/check-availability', { params })),
};

export const paymentApi = {
  create: (payload) => body(api.post('/payments', payload)),
  list: (params) => body(api.get('/payments', { params })),
  get: (id) => body(api.get(`/payments/${id}`)),
  mine: () => body(api.get('/payments/my-payments')),
  updateStatus: (id, status) => body(api.put(`/payments/${id}/status`, { status })),
};

export const dashboardApi = {
  stats: () => body(api.get('/dashboard/stats')),
};
