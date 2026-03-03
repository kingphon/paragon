import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serveStatic } from 'hono/bun';
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from './trpc/router';
import { createContext } from './trpc/context';

const app = new Hono();

app.use(
  '/*',
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    credentials: true,
  }),
);

app.get('/health', (c) => c.json({ status: 'ok' }));

app.use('/trpc/*', async (c) => {
  const response = await fetchRequestHandler({
    endpoint: '/trpc',
    req: c.req.raw,
    router: appRouter,
    createContext: ({ req }) => createContext({ req }),
  });
  return response;
});

// Serve static frontend assets in production
if (process.env.NODE_ENV === 'production') {
  app.use('/assets/*', serveStatic({ root: '../web/dist' }));
  app.get('*', serveStatic({ root: '../web/dist', path: 'index.html' }));
}

export type { AppRouter } from './trpc/router';

export default {
  port: process.env.PORT || 3000,
  fetch: app.fetch,
};
