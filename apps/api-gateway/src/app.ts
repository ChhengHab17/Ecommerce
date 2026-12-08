import express from 'express';
import cors from 'cors';
import proxy from 'express-http-proxy';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { metrics } from '@packages/middleware/metrics';

import * as path from 'path';

const app = express();
app.use(metrics);
app.use(cors({
  origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','),
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))
app.use(morgan('dev'));
app.use(express.json({limit: '100mb'}));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));
app.use(cookieParser());
app.set('trust proxy', 1);

// Apply rate limit

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max:(req:any) => (req.user ? 1000 : 100),
  message: {error: 'Too many requests from this IP, please try again later.'},
  standardHeaders: true,
  legacyHeaders: true,
  keyGenerator: (req:any) => req.ip
});

app.use(limiter);

app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.get('/gateway-health', (req, res) => {
  res.send({ message: 'Welcome to api-gateway!' });
});

app.use('/product', proxy(process.env.PRODUCT_SERVICE_URL!));
app.use('/order', proxy(process.env.ORDER_SERVICE_URL!));
app.use('/', proxy(process.env.AUTH_SERVICE_URL!));

export default app;
