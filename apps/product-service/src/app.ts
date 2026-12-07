import express from 'express';
import cors from 'cors';
import { errorMiddleware } from '@packages/error-handler/error-middleware';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { metrics } from '@packages/middleware/metrics';
import router from './routes/product.routes';

const app = express();
app.use(metrics);
app.use(morgan('tiny'));
app.use(cors({
  origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','),
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))
// Product images are uploaded as base64 JSON, so the 100kb default is too small.
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

app.get('/', (req, res) => {
  res.send({ message: 'Welcome to product-service!' });
});
app.use('/api', router);
app.use(errorMiddleware);

export default app;
