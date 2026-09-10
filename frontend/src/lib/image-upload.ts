import apiClient from './api-client';

/**
 * Uploads an image file to the backend's generic upload endpoint.
 * This should be used for all standard image uploads (e.g., resume pictures, thumbnails)
 * rather than chunked video endpoints.
 */
export const uploadImageFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post('/courses/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });

    if (response.data && response.data.url) {
        return response.data.url;
    }

    throw new Error('Failed to get URL from upload response');
};
