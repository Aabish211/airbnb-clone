import { api } from './api';

export const uploadService = {
  async uploadImages(files, scope = 'listings') {
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('images', file);
    });

    const { data } = await api.post(`/uploads/images?scope=${encodeURIComponent(scope)}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
    });
    return data;
  },
};
