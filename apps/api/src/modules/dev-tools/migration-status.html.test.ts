import { describe, expect, it } from 'vitest';

import { compareMigrations } from './migration-status';
import { MIGRATION_LOG_LIMIT } from './migration-status.constants';
import { renderMigrationStatus } from './migration-status.html';

describe('renderMigrationStatus', () => {
  it('shows an up-to-date database and displays the applied time in Vietnam', () => {
    const name = '01_applied';
    const finishedAt = new Date('2026-12-20T18:30:00.000Z');
    const html = renderMigrationStatus(
      compareMigrations([name], [{ name, finishedAt, rolledBackAt: null, logs: null }]),
    );

    expect(html).toContain('Database đã cập nhật');
    expect(html).toContain('Đã áp');
    expect(html).toContain('01:30:00');
    expect(html).toContain('21/12/2026');
    expect(html).toContain('Asia/Ho_Chi_Minh');
    expect(html).not.toContain('pnpm db:migrate');
    expect(html).toContain('href="/api/v1/dev/migrations"');
  });

  it('shows recovery commands only when there are pending migrations', () => {
    const html = renderMigrationStatus(compareMigrations(['01_pending'], []));

    expect(html).toContain('Database thiếu 1 migration');
    expect(html).toContain('Chưa áp');
    expect(html).toContain('pnpm db:migrate');
    expect(html).toContain('prisma migrate deploy');
    expect(html).toContain('Sau đó khởi động lại API');
    expect(html).not.toContain('<form');
  });

  it('escapes migration names, error messages, and the first 500 characters of logs', () => {
    const malicious = `<script>"'&</script>`;
    const escaped = '&lt;script&gt;&quot;&#39;&amp;&lt;/script&gt;';
    const partialLog = malicious.padEnd(MIGRATION_LOG_LIMIT, 'x');
    const report = compareMigrations(
      [malicious],
      [{ name: malicious, finishedAt: null, rolledBackAt: null, logs: partialLog + 'LOG_TAIL' }],
    );
    const html = renderMigrationStatus({
      ...report,
      response: { ...report.response, message: malicious },
    });

    expect(html).toContain(`<code>${escaped}</code>`);
    expect(html).toContain(`class="summary problem">${escaped}</p>`);
    expect(html).toContain(`<pre>${escaped}${partialLog.slice(malicious.length)}</pre>`);
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('LOG_TAIL');
  });
});
