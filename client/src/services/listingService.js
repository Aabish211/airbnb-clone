import { api } from './api';

export const listingService = {
  async getMeta() {
    const { data } = await api.get('/listings/meta');
    return data;
  },

  async getListings(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, val]) => val !== undefined && val !== null && val !== '' && val !== 'All'
      )
    );
    const { data } = await api.get('/listings', { params: cleanParams });
    return data;
  },

  async getListingById(id) {
    const { data } = await api.get(`/listings/${id}`);
    return data;
  },

  async getMyListings() {
    const { data } = await api.get('/listings/my-listings');
    return data;
  },

  async createListing(payload) {
    const { data } = await api.post('/listings', payload);
    return data;
  },

  async updateListing(id, payload) {
    const { data } = await api.put(`/listings/${id}`, payload);
    return data;
  },

  async deleteListing(id) {
    const { data } = await api.delete(`/listings/${id}`);
    return data;
  },
};
