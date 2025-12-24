import { useEffect } from 'react';
import axios from 'axios';
import Login from './pages/login';

const App = () => {
   useEffect(() => {
      void (async () => {
         try {
            await axios.get('/api/test'); // Vite proxy → backend
         } catch (err) {
            console.error(err);
         }
      })();
   }, []);

   return <Login />;
};

export default App;
