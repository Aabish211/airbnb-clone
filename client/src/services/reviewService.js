import { api } from './api';

export const reviewService = {
  async getListingReviews(listingId) {
    const { data } = await api.get(`/reviews/listing/${listingId}`);
    return data;
  },

  async checkEligibility(listingId) {
    const { data } = await api.get(`/reviews/eligibility/${listingId}`);
    return data;
  },

  async getMyReviews() {
    const { data } = await api.get('/reviews/my-reviews');
    return data;
  },

  async createReview(payload) {
    const { data } = await api.post('/reviews', payload);
    return data;
  },

  async updateReview(id, payload) {
    const { data } = await api.put(`/reviews/${id}`, payload);
    return data;
  },

  async deleteReview(id) {
    const { data } = await api.delete(`/reviews/${id}`);
    return data;
  },
};
