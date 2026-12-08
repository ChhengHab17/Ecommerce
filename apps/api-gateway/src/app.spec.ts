import request from 'supertest';

// The proxies read their targets when the app is loaded, so set them first.
process.env.AUTH_SERVICE_URL = 'http://localhost:5000';
process.env.PRODUCT_SERVICE_URL = 'http://localhost:5002';
process.env.ORDER_SERVICE_URL = 'http://localhost:5003';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const app = require('./app').default;

describe('api-gateway', () => {
  it('GET /gateway-health returns the welcome message', async () => {
    const res = await request(app).get('/gateway-health');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Welcome to api-gateway!');
  });

  it('sends CORS headers for an allowed origin', async () => {
    const res = await request(app)
      .get('/gateway-health')
      .set('Origin', 'http://localhost:3000');
    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
  });
});
