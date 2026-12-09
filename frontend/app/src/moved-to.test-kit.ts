import { expect } from 'bun:test';

/** Ожидаемый исход «перешёл на экран `screen` с этими параметрами». */
export const movedTo = (screen: string, params: Record<string, unknown>) => ({
  kind: 'moved' as const,
  address: { screen: expect.stringMatching(new RegExp(`/${screen}$`)), params },
});
