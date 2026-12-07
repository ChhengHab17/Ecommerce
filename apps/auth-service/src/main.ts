/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import app from './app';
import { seedAdmin } from './utils/seedAdmin';

const port = process.env.PORT || 5000;

const server = app.listen(port, () => {
  console.log(`Listening at http://localhost:${port}/api`);
  seedAdmin().catch(console.error);
  console.log(`Swagger docs available at http://localhost:${port}/docs-json`);
});
server.on('error', console.error);
