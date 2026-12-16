import { Worker } from 'bullmq';
import { pino } from 'pino';

import { getEnv } from '@/config/env';
import { processNotification } from '@/jobs/notification.job';
import { QUEUES } from '@/jobs/queues';

const env = getEnv();
const logger = pino({ level: env.LOG_LEVEL });
const connection = { url: env.REDIS_URL };

const notifications = new Worker(
  QUEUES.notifications,
  async (job) =>
    processNotification(job.data, (payload) => {
      // Channel senders (email, SMS, push) are added with the notification module.
      logger.info({ jobId: job.id, channel: payload.channel }, 'notification queued for delivery');
      return Promise.resolve();
    }),
  { connection },
);

notifications.on('error', (error) => {
  logger.error({ err: error }, 'notification worker error');
});

notifications.on('failed', (job, error) => {
  logger.error({ jobId: job?.id, err: error }, 'notification job failed');
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'shutting down worker');
  await notifications.close();
}

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    shutdown(signal).catch((error: unknown) => {
      logger.error({ err: error }, 'worker shutdown failed');
      process.exitCode = 1;
    });
  });
}
