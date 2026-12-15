// Adds custom jest-dom matchers (toBeInTheDocument, toHaveTextContent, ...) to Vitest's expect.
import '@testing-library/jest-dom/vitest';

const originalError = console.error;

const EXACT_SEARCH_TAG_WARNING = /^The tag <search> is unrecognized in this browser\.?$/u;

function isSearchTagWarning(args: unknown[]): boolean {
  const firstArg = args[0];
  return typeof firstArg === 'string' && EXACT_SEARCH_TAG_WARNING.test(firstArg.trim());
}

console.error = (...args: unknown[]) => {
  if (isSearchTagWarning(args)) {
    return;
  }
  originalError(...args);
};
