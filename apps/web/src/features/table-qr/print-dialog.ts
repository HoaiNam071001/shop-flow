const PRINT_DELAY_MS = 0;

/** Opens the browser print dialog after the page has rendered what it should print. */
export function openPrintDialog(): void {
  window.setTimeout(() => {
    window.print();
  }, PRINT_DELAY_MS);
}
