import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { buildContainer } from './container.js';

async function bootstrap() {
  const dbMode = await connectDatabase();
  const container = buildContainer(dbMode);
  const app = createApp(container);

  const server = app.listen(env.PORT, () => {
    console.log(
      `[BrainArcade Server] Running on http://localhost:${env.PORT} | DB=${dbMode} | Sarvam=${
        env.SARVAM_API_KEY ? 'READY' : 'MISSING'
      }`
    );
  });

  const shutdown = () => {
    console.log('\n[BrainArcade Server] Shutting down gracefully...');
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[BrainArcade Server] Fatal startup error:', err);
  process.exit(1);
});
