import { NextFunction, Request, Response } from 'express';
import client from 'prom-client';

// CPU, memory, event loop and other Node.js process metrics
client.collectDefaultMetrics();

const labelNames = ['method', 'route', 'status'] as const;

const requestCount = new client.Counter({
  name: 'http_requests_total',
  help: 'Number of HTTP requests',
  labelNames,
});

const requestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames,
});

// Register before every other middleware: it serves GET /metrics and times all other requests.
export const metrics = async (req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/metrics') {
    res.set('Content-Type', client.register.contentType);
    return res.send(await client.register.metrics());
  }

  const stopTimer = requestDuration.startTimer();
  res.on('finish', () => {
    // Use the route pattern, not the URL, so /products/123 and /products/456 share one series.
    // Proxied gateway requests have no route, so they are labelled by mount path (e.g. /product).
    const labels = {
      method: req.method,
      route: req.route?.path ?? (req.baseUrl || 'other'),
      status: res.statusCode,
    };
    requestCount.inc(labels);
    stopTimer(labels);
  });
  return next();
};
