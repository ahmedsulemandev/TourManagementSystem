
import { useEffect, useState } from 'react';
import api from './services/api';

function App() {
  const [message, setMessage] = useState('Connecting...');
  
  useEffect(() => {
    api.get('/test-db')
      .then((response) => {
        setMessage(`Connected to database: ${response.data.database}`);
      })
      .catch(() => {
        setMessage('Backend connection failed!');
      });
  }, []);

  return (
    <div className="min-h-screen bg-green-950 text-white flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">MountainMate</h1>
        <p>{message}</p>
      </div>
    </div>
  );
}

export default App;
