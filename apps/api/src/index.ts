import { buildApp } from "./app.js";
import { env } from "./env.js";
import { startReconciliationJob } from "./modules/payments/reconciliation.js";

async function bootstrap() {
  const app = await buildApp();
  try {
    await app.listen({ port: env.PORT, host: env.HOST });
    app.log.info(`LMS API listening on http://${env.HOST}:${env.PORT}`);
    // Background sweep: recover "paid but tab closed" purchases by polling the
    // gateway for stale PENDING transactions and finalising enrollment.
    startReconciliationJob(app.log);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

bootstrap();
