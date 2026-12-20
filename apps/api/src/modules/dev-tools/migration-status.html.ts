import {
  MIGRATION_COMMANDS,
  MIGRATION_LOCALE,
  MIGRATION_LOG_LIMIT,
  MIGRATION_STATUS,
  MIGRATION_TEXT,
  MIGRATION_TIME_ZONE,
  MIGRATIONS_PAGE_PATH,
} from './migration-status.constants';
import {
  type Migration,
  type MigrationReport,
  type MigrationStatusResponse,
} from './migration-status.schema';
import { MIGRATION_STATUS_STYLES } from './migration-status.styles';

const dateTime = new Intl.DateTimeFormat(MIGRATION_LOCALE, {
  timeZone: MIGRATION_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function appliedTime(appliedAt: string | null): string {
  if (appliedAt === null) {
    return escapeHtml(MIGRATION_TEXT.unknownTime);
  }
  const localTime = dateTime.format(new Date(appliedAt));
  return `<time datetime="${escapeHtml(appliedAt)}">${escapeHtml(localTime)}</time>`;
}

function migrationRow(migration: Migration, log: string | undefined): string {
  const { name, state, appliedAt } = migration;
  const details = log
    ? `<details><summary>${escapeHtml(MIGRATION_TEXT.failureLogs)}</summary><pre>${escapeHtml(log.slice(0, MIGRATION_LOG_LIMIT))}</pre></details>`
    : '';
  return `<tr>
    <td><code>${escapeHtml(name)}</code></td>
    <td><strong class="${escapeHtml(state)}">${escapeHtml(MIGRATION_TEXT.states[state])}</strong>${details}</td>
    <td>${appliedTime(appliedAt)}</td>
  </tr>`;
}

function summaryText(response: MigrationStatusResponse): string {
  switch (response.status) {
    case MIGRATION_STATUS.upToDate:
      return MIGRATION_TEXT.upToDate;
    case MIGRATION_STATUS.pending:
      return MIGRATION_TEXT.pending(response.pending.length);
    case MIGRATION_STATUS.problem:
      return response.message ?? MIGRATION_TEXT.problem;
  }
}

function migrationCommands(response: MigrationStatusResponse): string {
  if (response.pending.length === 0) {
    return '';
  }
  const pending =
    response.status === MIGRATION_STATUS.problem
      ? `<p class="pending"><strong>${escapeHtml(MIGRATION_TEXT.pending(response.pending.length))}</strong></p>`
      : '';
  return `<section class="commands">
    ${pending}
    <p>${escapeHtml(MIGRATION_TEXT.migrate)}</p>
    <pre><code>${escapeHtml(MIGRATION_COMMANDS.migrate)}</code></pre>
    <p>${escapeHtml(MIGRATION_TEXT.deploy)}</p>
    <pre><code>${escapeHtml(MIGRATION_COMMANDS.deploy)}</code></pre>
    <p>${escapeHtml(MIGRATION_TEXT.restart)}</p>
  </section>`;
}

function migrationTable(report: MigrationReport): string {
  if (report.response.migrations.length === 0) {
    return `<p>${escapeHtml(MIGRATION_TEXT.empty)}</p>`;
  }
  const rows = report.response.migrations
    .map((migration) => migrationRow(migration, report.failureLogs.get(migration.name)))
    .join('');
  return `<div class="table-wrap"><table>
    <thead><tr>
      <th scope="col">${escapeHtml(MIGRATION_TEXT.migrationName)}</th>
      <th scope="col">${escapeHtml(MIGRATION_TEXT.state)}</th>
      <th scope="col">${escapeHtml(MIGRATION_TEXT.appliedAt)} (${escapeHtml(MIGRATION_TIME_ZONE)})</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

export function renderMigrationStatus(report: MigrationReport): string {
  const { response } = report;
  const title = escapeHtml(MIGRATION_TEXT.title);
  return `<!doctype html>
<html lang="${escapeHtml(MIGRATION_LOCALE)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>${MIGRATION_STATUS_STYLES}</style>
</head>
<body>
  <main>
    <header><h1>${title}</h1><a class="refresh" href="${escapeHtml(MIGRATIONS_PAGE_PATH)}">${escapeHtml(MIGRATION_TEXT.refresh)}</a></header>
    <p class="summary ${escapeHtml(response.status)}">${escapeHtml(summaryText(response))}</p>
    ${migrationCommands(response)}
    ${migrationTable(report)}
  </main>
</body>
</html>`;
}
