import { useState } from 'react';

export const useFileUpload = () => {
    const [files, setFiles] = useState<File[]>([]);
    const [isUploading, setIsUploading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const clearFiles = () => setFiles([]);

    return {
        files,
        isUploading,
        setIsUploading,
        handleFileChange,
        removeFile,
        clearFiles
    };
};
