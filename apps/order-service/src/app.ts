import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { errorMiddleware } from '@packages/error-handler/error-middleware';
import { metrics } from '@packages/middleware/metrics';
import router from './routes/order.routes';

const app = express();
app.use(metrics);
app.use(morgan('tiny'));

app.use(
  cors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','),
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
  res.send({ message: 'Welcome to order-service!' });
});

app.use('/api', router);

app.use(errorMiddleware);

export default app;
