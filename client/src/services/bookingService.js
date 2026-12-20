import { api } from './api';

export const bookingService = {
  async checkAvailability(listingId, params = {}) {
    const { data } = await api.get(`/bookings/availability/${listingId}`, {
      params,
    });
    return data;
  },

  async createBooking(payload) {
    const { data } = await api.post('/bookings', payload);
    return data;
  },

  async getMyBookings() {
    const { data } = await api.get('/bookings/my-bookings');
    return data;
  },

  async getHostBookings() {
    const { data } = await api.get('/bookings/host-bookings');
    return data;
  },

  async getBookingById(id) {
    const { data } = await api.get(`/bookings/${id}`);
    return data;
  },

  async cancelBooking(id, reason = '') {
    const { data } = await api.patch(`/bookings/${id}/cancel`, { reason });
    return data;
  },

  async updateBookingStatus(id, status, reason = '') {
    const { data } = await api.patch(`/bookings/${id}/status`, {
      status,
      reason,
    });
    return data;
  },

  async devCompleteBooking(id) {
    const { data } = await api.patch(`/bookings/${id}/dev-complete`);
    return data;
  },
};
