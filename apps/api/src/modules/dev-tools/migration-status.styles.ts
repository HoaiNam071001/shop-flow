export const MIGRATION_STATUS_STYLES = `
  :root {
    color-scheme: light dark;
    --background: #f5f7fa;
    --surface: #fff;
    --text: #182335;
    --line: #ced6e1;
    --success: #12623f;
    --danger: #a51e2c;
    --warning: #775100;
    --link: #174eac;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --background: #101720;
      --surface: #192330;
      --text: #e5edf7;
      --line: #455468;
      --success: #82dcb0;
      --danger: #ff9eab;
      --warning: #f5d17b;
      --link: #acccff;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: clamp(1rem, 4vw, 3rem);
    font: 1rem/1.5 system-ui, sans-serif;
    color: var(--text);
    background: var(--background);
  }
  main { max-width: 70rem; margin-inline: auto; }
  header { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; justify-content: space-between; }
  h1 { margin: 0; font-size: 1.5rem; }
  a { color: var(--link); }
  a:focus-visible, summary:focus-visible { outline: 2px solid var(--link); outline-offset: 3px; }
  .refresh { padding: .4rem .75rem; border: 1px solid var(--line); border-radius: .4rem; background: var(--surface); }
  .summary { margin-block: 1.25rem; font-size: clamp(1.4rem, 4vw, 2rem); font-weight: 700; }
  .up_to_date, .applied { color: var(--success); }
  .pending, .failed { color: var(--danger); }
  .problem, .rolled_back, .database_only { color: var(--warning); }
  .commands, .table-wrap {
    margin-block: 1rem;
    border: 1px solid var(--line);
    border-radius: .5rem;
    background: var(--surface);
  }
  .commands { padding: 1rem; }
  .commands p { margin-block: 0 .65rem; }
  .commands p:last-child { margin-bottom: 0; }
  pre { padding: .75rem; white-space: pre-wrap; overflow-wrap: anywhere; background: var(--background); }
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; text-align: start; }
  th, td { padding: .75rem; text-align: start; vertical-align: top; border-bottom: 1px solid var(--line); }
  tbody tr:last-child td { border-bottom: 0; }
  td:first-child { overflow-wrap: anywhere; }
  time { white-space: nowrap; }
  details { margin-top: .5rem; }
  details pre { color: var(--text); }
`;
