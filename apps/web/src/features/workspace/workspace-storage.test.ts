import { afterEach, describe, expect, it, vi } from 'vitest';

import { WORKSPACE_STORAGE_KEY, isRemembered, readChoice, saveChoice } from './workspace-storage';

const USER = 'user-1';
const BRANCH = '0198a000-0000-7000-8000-0000000000b1';
const OTHER_BRANCH = '0198a000-0000-7000-8000-0000000000b2';

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('workspace storage', () => {
  it('when the choice is not remembered then it lasts for this tab only', () => {
    saveChoice({ userId: USER, branchId: BRANCH, space: 'pos' }, false);

    expect(readChoice(USER)).toMatchObject({ branchId: BRANCH, space: 'pos' });
    expect(isRemembered(USER)).toBe(false);
  });

  it('when remember is turned off then the device copy is removed', () => {
    saveChoice({ userId: USER, branchId: BRANCH, space: 'pos' }, true);
    saveChoice({ userId: USER, branchId: BRANCH, space: 'pos' }, false);

    expect(localStorage.getItem(WORKSPACE_STORAGE_KEY)).toBeNull();
  });

  it('when the tab and the device disagree then the tab wins', () => {
    saveChoice({ userId: USER, branchId: BRANCH, space: 'pos' }, true);
    sessionStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({ userId: USER, branchId: OTHER_BRANCH, space: 'admin' }),
    );

    expect(readChoice(USER)).toMatchObject({ branchId: OTHER_BRANCH, space: 'admin' });
  });

  it.each([
    ['another user', JSON.stringify({ userId: 'user-2', branchId: BRANCH, space: 'pos' })],
    ['broken JSON', '{not json'],
    [
      'a branch id that is not a UUID',
      JSON.stringify({ userId: USER, branchId: 'x', space: 'pos' }),
    ],
  ])('when the stored value belongs to %s then it is ignored', (_case, raw) => {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, raw);

    expect(readChoice(USER)).toBeNull();
  });

  it('when the browser blocks storage then nothing is saved and nothing crashes', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(() => {
      saveChoice({ userId: USER, branchId: BRANCH, space: 'pos' }, true);
    }).not.toThrow();
    expect(readChoice(USER)).toBeNull();
  });
});
