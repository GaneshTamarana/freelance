/**
 * Cloudinary Media URL Builder for FreelanceHub
 * Handles transformation and delivery for Images, Videos, and PDFs.
 * 
 * FIX: Robust parser that handles optional transformations and versions.
 */

export interface CloudinaryMetadata {
    public_id: string;
    version: number | string;
    format: string;
    cloud_name: string;
    resource_type: string;
    storage_type: string;
}

/**
 * Extracts Cloudinary metadata from a standard URL.
 * More robust than simple splitting; handles optional transformations.
 */
export const parseCloudinaryUrl = (url: string): CloudinaryMetadata | null => {
    if (!url || !url.includes('cloudinary.com')) return null;

    try {
        // Handle URLs with extensions like .pdf.jpg or transformations in path
        const urlObj = new URL(url);
        const parts = urlObj.pathname.split('/');

        // parts[0] is empty, parts[1] is cloud_name
        const cloud_name = parts[1];

        // Find indices for resource_type and storage_type
        // Structure: /<cloud>/<resource>/<storage>/<transforms>/v<version>/<id>.<ext>
        const storageTypes = ['upload', 'authenticated', 'private'];
        let typeIndex = -1;
        let storage_type = 'upload';

        for (const t of storageTypes) {
            const idx = parts.indexOf(t);
            if (idx !== -1) {
                typeIndex = idx;
                storage_type = t;
                break;
            }
        }

        if (typeIndex === -1) return null;
        const resource_type = parts[typeIndex - 1]; // image, video, raw

        // Identify starting point of Public ID
        // Typically it follows vXXXXXXXX or transformations
        let publicIdIndex = -1;
        let version = '';

        for (let i = typeIndex + 1; i < parts.length; i++) {
            // Version starts with 'v' and is followed by many digits
            if (/^v\d{8,}$/.test(parts[i])) {
                version = parts[i].substring(1);
                publicIdIndex = i + 1;
                break;
            }
        }

        // Fallback if no version is found (e.g., direct URL without versioning)
        if (publicIdIndex === -1) {
            // Usually, the last part(s) that don't look like transformations are the public ID
            // Simple heuristic for this app: skip known transformation patterns
            publicIdIndex = typeIndex + 1;
            while (publicIdIndex < parts.length - 1 && (parts[publicIdIndex].includes(',') || parts[publicIdIndex].includes('_'))) {
                publicIdIndex++;
            }
        }

        const restParts = parts.slice(publicIdIndex);
        const fullPath = restParts.join('/');

        const dotIndex = fullPath.lastIndexOf('.');
        const format = dotIndex !== -1 ? fullPath.substring(dotIndex + 1) : '';
        const public_id = dotIndex !== -1 ? fullPath.substring(0, dotIndex) : fullPath;

        return {
            public_id,
            version,
            format,
            cloud_name,
            resource_type,
            storage_type
        };
    } catch (e) {
        console.error("Failed to parse Cloudinary URL", e);
        return null;
    }
};

/**
 * Generates specific delivery URLs for various media types.
 */
export const mediaUrlBuilder = {
    /**
     * PDF Preview URL (inline view)
     * STEP 2: Respect original storage type and handle signed URLs.
     */
    getPDFPreviewUrl: (url: string) => {
        if (!url) return url;

        // CRITICAL: If the URL is signed, do NOT modify it. Any change to transformations or path
        // will invalidate the signature and result in a 401/403 error.
        if (url.includes('/s--')) return url;

        // If it's already a transformation URL from Cloudinary, ensure f_pdf is present if missing
        if (url.includes('cloudinary.com') && url.includes('/upload/') && !url.includes('/f_pdf/')) {
            // ... non-signed specific logic could go here if needed, 
            // but for now we follow the existing flow for un-signed URLs
        }

        const meta = parseCloudinaryUrl(url);
        if (!meta) return url;

        // Strip fl_attachment from un-signed URLs if needed
        if (url.includes('fl_attachment') && !url.includes('/s--')) {
            return url.replace('fl_attachment,', '').replace(',fl_attachment', '');
        }

        // Force f_pdf for PDFs in image resource type.
        // We MUST use f_pdf to get the binary.
        if (meta.resource_type === 'image') {
            const baseUrl = `https://res.cloudinary.com/${meta.cloud_name}/image/${meta.storage_type}`;
            const versionPart = meta.version ? `v${meta.version}/` : '';
            return `${baseUrl}/f_pdf/${versionPart}${meta.public_id}.pdf`;
        }

        return url;
    },

    /**
     * PDF Download URL (forced attachment)
     */
    getPDFDownloadUrl: (url: string) => {
        if (!url) return url;
        if (url.includes('?') || url.includes('/s--')) return url;
        const meta = parseCloudinaryUrl(url);
        if (!meta) return url;

        if (meta.resource_type === 'image') {
            const baseUrl = `https://res.cloudinary.com/${meta.cloud_name}/image/${meta.storage_type}`;
            const versionPart = meta.version ? `v${meta.version}/` : '';
            return `${baseUrl}/fl_attachment,f_pdf/${versionPart}${meta.public_id}.pdf`;
        }

        return url;
    },

    /**
     * PDF Thumbnail URL (pg_1, w_400, f_jpg)
     */
    getPDFThumbnailUrl: (url: string, width: number = 400) => {
        const meta = parseCloudinaryUrl(url);
        if (!meta) return null;

        if (meta.resource_type !== 'image') return null;

        // Thumbnails always use f_jpg for delivery
        const baseUrl = `https://res.cloudinary.com/${meta.cloud_name}/image/upload`;
        const versionPart = meta.version ? `v${meta.version}/` : '';
        return `${baseUrl}/pg_1,w_${width},c_fill,g_north,f_jpg,q_auto/${versionPart}${meta.public_id}.jpg`;
    },

    /**
     * General Image URL with auto-optimization
     */
    getOptimizedImageUrl: (url: string, width?: number) => {
        if (!url || !url.includes('cloudinary.com') || url.includes('?') || url.includes('/s--')) return url;
        const meta = parseCloudinaryUrl(url);
        if (!meta || meta.resource_type === 'raw') return url;

        let transform = 'f_auto,q_auto';
        if (width) transform += `,w_${width},c_limit`;

        // Guard: if version is empty, omit the version segment entirely to avoid
        // a double-slash in the URL (e.g. .../transform//public_id.ext)
        if (meta.version) {
            return `https://res.cloudinary.com/${meta.cloud_name}/${meta.resource_type}/${meta.storage_type}/${transform}/v${meta.version}/${meta.public_id}.${meta.format}`;
        }
        // No version — build URL without it
        return `https://res.cloudinary.com/${meta.cloud_name}/${meta.resource_type}/${meta.storage_type}/${transform}/${meta.public_id}.${meta.format}`;
    },

    /**
     * Returns the type of the media based on URL or extension
     */
    getMediaType: (url: string, fileName?: string): 'image' | 'video' | 'pdf' | 'audio' | 'other' => {
        if (!url && !fileName) return 'other';
        const cleanUrl = (url || '').split('?')[0].toLowerCase();
        const checkString = (fileName ? `${fileName} ${cleanUrl}` : cleanUrl).toLowerCase();

        if (/\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|heic|heif|ico)$/i.test(checkString) || checkString.includes('image')) return 'image';
        if (/\.(mp4|webm|mov|ogg|mkv|avi|wmv|flv|m4v|3gp|mts|ts|vob)$/i.test(checkString) || cleanUrl.includes('/video/')) {
            if (/\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(checkString) || (cleanUrl.includes('audio') && !cleanUrl.includes('video'))) return 'audio';
            return 'video';
        }
        if (/\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(checkString)) return 'audio';
        if (checkString.endsWith('.pdf') || cleanUrl.includes('f_pdf') || (cleanUrl.includes('/image/') && checkString.includes('.pdf'))) return 'pdf';
        return 'other';
    }
};

export default mediaUrlBuilder;
