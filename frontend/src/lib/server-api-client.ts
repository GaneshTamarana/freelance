import axios from 'axios';

const getServerBaseUrl = () => {
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';
    const cleanUrl = backendUrl.replace(/\/api\/v1\/?$/, '').replace(/\/api\/?$/, '');
    return `${cleanUrl}/api`;
};

export const serverApiClient = axios.create({
    baseURL: getServerBaseUrl(),
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 15000,
});

export default serverApiClient;
