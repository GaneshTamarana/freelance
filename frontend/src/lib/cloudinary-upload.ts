import apiClient from './api-client';
import axios from 'axios';

interface CloudinaryUploadOptions {
    onProgress?: (progress: number) => void;
    folder?: string;
}

/**
 * Uploads a file directly to Cloudinary using signed chunked uploads.
 * This is highly efficient for large videos and handles connection interruptions.
 */
export const uploadToCloudinary = async (file: File, options: CloudinaryUploadOptions = {}) => {
    const { onProgress, folder = 'videos' } = options;
    const chunkSize = 6 * 1024 * 1024; // 6MB chunks (Cloudinary minimum is 5MB)
    const totalSize = file.size;
    const eagerTransformations = 'sp_full_hd/m3u8|sp_hd/m3u8|sp_sd/m3u8';
    const uniqueUploadId = `uqid_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    // 1. Get signature for the entire process
    const paramsToSign = {
        folder,
        eager: eagerTransformations,
        eager_async: true,
        type: 'authenticated', // Ensure video is private
        timestamp: Math.round(new Date().getTime() / 1000),
    };

    const { data: signData } = await apiClient.post('/courses/signature', paramsToSign);
    const { signature, timestamp, apiKey, cloudName } = signData;

    let uploadedBytes = 0;
    let lastResult = null;

    // 2. Upload in chunks
    for (let start = 0; start < totalSize; start += chunkSize) {
        const end = Math.min(start + chunkSize, totalSize);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('file', chunk);
        formData.append('api_key', apiKey);
        formData.append('timestamp', timestamp.toString());
        formData.append('signature', signature);
        formData.append('folder', folder);
        formData.append('type', 'authenticated'); // Match the signature
        formData.append('eager', eagerTransformations);
        formData.append('eager_async', 'true');

        const contentRange = `bytes ${start}-${end - 1}/${totalSize}`;

        const response = await axios.post(
            `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
            formData,
            {
                headers: {
                    'X-Unique-Upload-Id': uniqueUploadId,
                    'Content-Range': contentRange,
                },
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        const chunkProgress = (progressEvent.loaded / progressEvent.total) * chunk.size;
                        const currentTotalProgress = Math.round(((uploadedBytes + chunkProgress) * 100) / totalSize);
                        if (onProgress) onProgress(currentTotalProgress);
                    }
                },
            }
        );

        uploadedBytes += chunk.size;
        lastResult = response.data;
    }

    return lastResult;
};
