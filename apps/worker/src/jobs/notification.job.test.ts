import { describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';

import { processNotification } from './notification.job';

describe('processNotification', () => {
  it('sends a valid job', async () => {
    const send = vi.fn(() => Promise.resolve());
    const data = { channel: 'email', recipientId: 'u1', template: 'shift-closed' };
    await expect(processNotification(data, send)).resolves.toEqual(data);
    expect(send).toHaveBeenCalledWith(data);
  });

  it('rejects an invalid payload without sending', async () => {
    const send = vi.fn(() => Promise.resolve());
    await expect(processNotification({ channel: 'fax' }, send)).rejects.toBeInstanceOf(ZodError);
    expect(send).not.toHaveBeenCalled();
  });
});
