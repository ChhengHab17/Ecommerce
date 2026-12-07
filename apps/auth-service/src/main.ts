/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import express from 'express';
import cors from 'cors';
import * as path from 'path';
import { errorMiddleware } from '@packages/error-handler/error-middleware';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { metrics } from '@packages/middleware/metrics';
import router from './routes/auth.routes';
import swaggerUi from 'swagger-ui-express';
import { seedAdmin } from './utils/seedAdmin';
const swaggerDocument = require("./swagger-output.json");
const app = express();
app.use(metrics);
app.use(morgan('tiny'));
app.use(cors({
  origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','),
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))
app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
  res.send({ message: 'Welcome to auth-service!' });
});
app.use('/api-doc', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get('/docs-json', (req, res) => {
  res.json(swaggerDocument);
});
app.use('/api', router);
app.use(errorMiddleware);
const port = process.env.PORT || 5000;

const server = app.listen(port, () => {
  console.log(`Listening at http://localhost:${port}/api`);
  seedAdmin().catch(console.error);
  console.log(`Swagger docs available at http://localhost:${port}/docs-json`);
});
server.on('error', console.error);
