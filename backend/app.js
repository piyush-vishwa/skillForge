import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

// Behind a hosting proxy (Render, Railway, Heroku...) the client IP comes from
// X-Forwarded-For. Needed for correct rate limiting.
if (env.isProduction) app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(helmet());

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true, // allows the refresh-token cookie
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'SkillForge API is running', time: new Date().toISOString() });
});

app.use('/api', apiLimiter, routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;