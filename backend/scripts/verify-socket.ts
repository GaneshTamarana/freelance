
import { io } from 'socket.io-client';

const socket = io('http://localhost:4000/communication', {
    transports: ['websocket'],
});

socket.on('connect', () => {
    console.log('✅ Connected to /communication namespace');
    console.log('Sending sentence_correct event...');
    socket.emit('sentence_correct', { text: 'He go to school.', userId: 'test-user' });
});

socket.on('correction_result', (data) => {
    console.log('✅ Received correction_result:', data);
    process.exit(0);
});

socket.on('connect_error', (err) => {
    console.error('❌ Connection Error:', err.message);
    process.exit(1);
});

socket.on('error', (err) => {
    console.error('❌ Socket Error:', err);
});

setTimeout(() => {
    console.log('⏰ Timeout waiting for response');
    process.exit(1);
}, 10000);
