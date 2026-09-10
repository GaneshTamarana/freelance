import apiClient from './api-client';
import axios from 'axios';
import { toast } from 'sonner';

/**
 * PRODUCTION-READY UPLOADER (ENHANCED)
 */
export const uploadFile = async (file: File, options: any = {}) => {
    let { onProgress, folder = 'messaging', resourceType = 'auto', format, background } = options;
    const fileType = file.type?.toLowerCase() || '';
    const isPdf = fileType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (resourceType === 'auto') {
        if (fileType.startsWith('image/')) resourceType = 'image';
        else if (isPdf) resourceType = 'image';
        else if (fileType.startsWith('video/')) resourceType = 'video';
        else resourceType = 'raw';
    }

    try {
        const { data: signData } = await apiClient.get('/messages/upload-signature', {
            params: { 
                folder, 
                format: format || (isPdf ? 'pdf' : undefined),
                background
            }
        });
        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', signData.apiKey);
        formData.append('timestamp', signData.timestamp.toString());
        formData.append('signature', signData.signature);
        formData.append('folder', folder);
        formData.append('type', 'upload');
        formData.append('use_filename', 'true');
        formData.append('unique_filename', 'true');
        if (format || isPdf) formData.append('format', format || 'pdf');
        if (background) formData.append('background', background);

        const response = await axios.post(
            `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`,
            formData,
            {
                onUploadProgress: (e) => {
                    if (e.total && onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
                },
            }
        );
        return { ...response.data, clean_public_id: response.data.public_id, original_filename: file.name };
    } catch (error: any) {
        throw error;
    }
};

/**
 * PRODUCTION-READY DOWNLOADER
 * 
 * DESIGN:
 * 1. Bypasses OS filename bugs by providing simple, clean names.
 * 2. Uses same-origin proxy to ensure file streams are trusted by Windows.
 * 3. Enforces Master-URL patterns to guarantee high-quality assets.
 */
export const downloadFile = (url: string, fileName: string): boolean => {
    try {
        if (!url) return false;

        // 1. MASTER URL SANITIZATION (Non-destructive)
        let downloadUrl = url;
        if (url.includes('cloudinary.com') && !url.includes('fl_attachment')) {
            // Ensure we are using the original asset source, not a cached fragment
            const versionMatch = url.match(/\/v\d+\//);
            if (versionMatch) {
                const uploadPart = url.indexOf('/upload/');
                downloadUrl = url.substring(0, uploadPart + 8) + 'fl_attachment' + url.substring(uploadPart + 7);
            }
        }

        // 2. FILENAME SANITIZATION (Crucial for Windows Path length limits)
        const parts = fileName.split('.');
        const ext = (parts.pop() || 'png').toLowerCase();
        // Extract a simple name to keep the path short and manageable for Windows
        const safeBase = parts.join('_').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
        const finalName = `${safeBase || 'asset'}.${ext}`;

        // 3. SECURE PROXY HANDOFF
        // Using our internal proxy ensures the browser sees this as a first-party download.
        const apiPrefix = typeof window !== 'undefined' && window.location.pathname.startsWith('/freelance') ? '/freelance' : '';
        const proxyUrl = `${apiPrefix}/api/download?url=${encodeURIComponent(downloadUrl)}&name=${encodeURIComponent(finalName)}`;
        
        console.log(`[Production Download] Initiating verified stream: ${finalName}`);
        
        const a = document.createElement('a');
        a.href = proxyUrl;
        a.download = finalName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        toast.success(`Download started`);
        return true;

    } catch (error: any) {
        console.warn('[Download Controller] Error:', error);
        toast.error('Download link interrupted');
        return false;
    }
};

export const uploadChatAttachment = async (file: File, chatId: string, messageId?: string, onProgress?: (p: number) => void) => {
    const formData = new FormData();
    // CRITICAL: Append metadata FIELDS before the FILE part for reliable Fastify multipart parsing
    formData.append('chatId', chatId);
    if (messageId) formData.append('messageId', messageId);
    formData.append('file', file);

    const response = await apiClient.post('/upload/chat', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (e) => {
            if (e.total && onProgress) onProgress(Math.round((e.loaded * 100) / e.total) || 0);
        },
    });
    return response.data;
};

export const compressImageIfNeeded = async (file: File, maxSizeBytes = 10485760): Promise<File> => {
    const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|heic|heif|ico)$/i.test(file.name);
    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|ogg|mov|avi|mkv|flv|wmv)$/i.test(file.name);

    if (!isImage) {
        const limit = 500 * 1024 * 1024; // 500MB limit for video/documents/raw assets
        if (file.size > limit) {
            const limitMb = limit / (1024 * 1024);
            throw new Error(`File "${file.name}" exceeds the maximum allowed size of ${limitMb}MB.`);
        }
        return file;
    }

    if (file.size <= maxSizeBytes) {
        return file;
    }

    console.log(`[Compression] Image size ${file.size} exceeds limit ${maxSizeBytes}. Compressing...`);

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    const MAX_WIDTH_HEIGHT = 2048;
                    if (width > MAX_WIDTH_HEIGHT || height > MAX_WIDTH_HEIGHT) {
                        if (width > height) {
                            height = Math.round((height * MAX_WIDTH_HEIGHT) / width);
                            width = MAX_WIDTH_HEIGHT;
                        } else {
                            width = Math.round((width * MAX_WIDTH_HEIGHT) / height);
                            height = MAX_WIDTH_HEIGHT;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        return reject(new Error('Canvas context not available'));
                    }

                    ctx.drawImage(img, 0, 0, width, height);

                    let quality = 0.85;
                    const getCompressedBlob = (q: number): Promise<Blob | null> => {
                        return new Promise((resolveBlob) => {
                            canvas.toBlob((blob) => resolveBlob(blob), 'image/jpeg', q);
                        });
                    };

                    const attemptCompression = async (q: number): Promise<File> => {
                        const blob = await getCompressedBlob(q);
                        if (!blob) throw new Error('Blob conversion failed');

                        if (blob.size > maxSizeBytes && q > 0.2) {
                            return attemptCompression(q - 0.15);
                        }

                        if (blob.size > maxSizeBytes) {
                            throw new Error(`Unable to compress "${file.name}" below 10MB.`);
                        }

                        const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", {
                            type: 'image/jpeg',
                            lastModified: Date.now(),
                        });

                        console.log(`[Compression] Success! Compressed size: ${compressedFile.size} bytes (original: ${file.size})`);
                        return compressedFile;
                    };

                    attemptCompression(quality).then(resolve).catch(reject);
                } catch (e) {
                    reject(e);
                }
            };
            img.onerror = () => reject(new Error('Failed to load image for compression'));
            img.src = event.target?.result as string;
        };
        reader.onerror = () => reject(new Error('Failed to read file for compression'));
        reader.readAsDataURL(file);
    });
};

