import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { registerAuthRoutes } from './server';

const app = express();

app.use(express.json());
app.use(cors());

registerAuthRoutes(app);

const port = process.env.PORT || 3000;

app.get('/api/test', (req: Request, res: Response) => {
   res.send('Hello World');
});

app.listen(port, () => {
   console.log(`Server is running on http://localhost:${port}`);
});
