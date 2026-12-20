import { api } from './api';

export const paymentService = {
  async processMockPayment(payload) {
    const { data } = await api.post('/payments/mock', payload);
    return data;
  },

  async getBookingPayments(bookingId) {
    const { data } = await api.get(`/payments/booking/${bookingId}`);
    return data;
  },

  async getMyPayments() {
    const { data } = await api.get('/payments/my-payments');
    return data;
  },
};
