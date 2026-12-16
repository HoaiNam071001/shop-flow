import { z } from 'zod';

export const notificationJobSchema = z.object({
  channel: z.enum(['email', 'sms', 'push']),
  recipientId: z.string().min(1),
  template: z.string().min(1),
});

export type NotificationJob = z.infer<typeof notificationJobSchema>;

export type NotificationSender = (job: NotificationJob) => Promise<void>;

/** Validates the payload, then hands it to the channel sender. Invalid payloads fail the job. */
export async function processNotification(
  data: unknown,
  send: NotificationSender,
): Promise<NotificationJob> {
  const job = notificationJobSchema.parse(data);
  await send(job);
  return job;
}
