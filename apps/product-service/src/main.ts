import app from './app';
import { initializeSiteConfig } from './initializeSiteConfig';

const port = process.env.PORT || 5002;

const server = app.listen(port, () => {
  console.log(`Listening at http://localhost:${port}/api`);
  initializeSiteConfig().catch(console.error);
});
server.on('error', console.error);
