import { api } from './api';

export const uploadService = {
  async uploadImages(files, scope = 'listings', { onImageUploaded } = {}) {
    const fileList = Array.from(files || []);
    const uploadedImages = [];
    let provider = null;

    for (const file of fileList) {
      const formData = new FormData();
      formData.append('images', file);

      try {
        const { data } = await api.post(
          `/uploads/images?scope=${encodeURIComponent(scope)}`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
            timeout: 60000,
          }
        );

        const batch = data?.images || [];
        provider = data?.provider || provider;
        uploadedImages.push(...batch);
        if (onImageUploaded && batch.length > 0) {
          onImageUploaded(batch);
        }
      } catch (err) {
        const reason =
          err?.response?.data?.message || err?.message || 'Upload failed.';
        const wrappedError = new Error(
          uploadedImages.length > 0
            ? `Uploaded ${uploadedImages.length} of ${fileList.length} images before "${file.name}" failed: ${reason}. Successful uploads were kept.`
            : reason
        );
        wrappedError.cause = err;
        wrappedError.status = err?.response?.status;
        wrappedError.uploadedImages = uploadedImages;
        wrappedError.failedFileName = file.name;
        throw wrappedError;
      }
    }

    return {
      success: true,
      provider,
      images: uploadedImages,
    };
  },
};
