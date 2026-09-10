
import fs from 'fs';
const path = 'src/modules/courses/courses.service.ts';

const newFunction = `    private getCloudinaryDetails(url: string | undefined): { publicId: string, storageType: string } | null {
        if (!url) {
            console.log('[getCloudinaryDetails] URL is null/undefined');
            return null;
        }

        console.log('[getCloudinaryDetails] Input URL:', url);

        if (!url.includes('res.cloudinary.com')) {
            console.log('[getCloudinaryDetails] Not a Cloudinary URL');
            return null;
        }

        try {
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            console.log('[getCloudinaryDetails] Pathname:', pathname);

            const parts = pathname.split('/').filter(p => p);
            console.log('[getCloudinaryDetails] Path parts:', parts);

            // Expected parts: [cloud_name, resource_type, type, ...rest]
            if (parts.length < 4) {
                console.error('[getCloudinaryDetails] Invalid Cloudinary URL structure');
                return null;
            }

            const storageType = parts[2]; // upload, authenticated, or private
            console.log('[getCloudinaryDetails] Storage type:', storageType);

            // Strategy: Find the LAST version segment (v12345). Everything after it is the public_id.
            // If no version found (unlikely for managed assets), fall back to skipping known metadata.
            
            let lastVersionIndex = -1;
            for (let i = 3; i < parts.length; i++) {
                if (/^v\\d+$/.test(parts[i])) { // Note escaped backslash for regex in string
                    lastVersionIndex = i;
                }
            }
            
            let startIndex = 3;
            if (lastVersionIndex !== -1) {
                // If found a version, the public_id starts immediately after the LAST version
                startIndex = lastVersionIndex + 1;
            } else {
                // Fallback: Skip signatures and obvious transformations
               while (startIndex < parts.length) {
                    const part = parts[startIndex];
                    if (part.startsWith('s--')) {
                        startIndex++;
                        continue;
                    }
                    if (part.includes(',') || part.startsWith('c_') || part.startsWith('l_')) {
                        startIndex++;
                        continue;
                    }
                    if (startIndex < parts.length && /^v\\d+$/.test(parts[startIndex])) {
                         startIndex++;
                         continue;
                    } 
                    break;
               }
            }

            const publicIdParts = parts.slice(startIndex);
            const publicIdWithExt = publicIdParts.join('/');
            const publicId = publicIdWithExt.replace(/\\.[^/.]+$/, '');

            console.log('[getCloudinaryDetails] Extracted public ID:', publicId);
            console.log('[getCloudinaryDetails] Result:', { publicId, storageType });

            return {
                publicId,
                storageType
            };
        } catch (error) {
            console.error('[getCloudinaryDetails] Error parsing URL:', error);
            return null;
        }
    }`;

try {
    let content = fs.readFileSync(path, 'utf8');

    // Include indentation in markers to be precise
    // Using string literals for exact match
    const startMarker = '    private getCloudinaryDetails(url: string | undefined): { publicId: string, storageType: string } | null {';
    const endMarker = '    private async signCourseVideos(course: any, watermark?: string): Promise<any> {';

    const startIndex = content.indexOf(startMarker);
    const endIndex = content.indexOf(endMarker);

    if (startIndex === -1 || endIndex === -1) {
        console.error('Start index:', startIndex);
        console.error('End index:', endIndex);
        throw new Error('Could not find function boundaries');
    }

    const beforePart = content.substring(0, startIndex);
    const afterPart = content.substring(endIndex);

    // Stitch it together with a blank line
    const finalContent = beforePart + newFunction + '\n\n' + afterPart;

    fs.writeFileSync(path, finalContent);
    console.log('Successfully updated courses.service.ts');

} catch (e) {
    console.error('Error:', e);
}
