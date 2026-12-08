import { describe, expect, it } from 'bun:test';
import { StreamAr } from './stream.ar';
import { stored } from './stream.fixture';
import type { StreamState } from './stream.state';

type Status = StreamState['status'];

const restore = (status: Status) => StreamAr.restore(stored(status));

/**
 * Вопросы допустимости перехода (F-43, D-72): UI решает по ним, а не по
 * `status` из view. Источник правды — `StreamArDef.transitions.<op>.from`.
 */
const matrix: ReadonlyArray<{
  status: Status;
  canActivate: boolean;
  canComplete: boolean;
  canArchive: boolean;
  isEnrolling: boolean;
  /** Поток идёт: только `active` (набор не считается). */
  isRunning: boolean;
  /** Тексты потока правятся, пока он не в архиве. */
  isDescriptionEditable: boolean;
  /** Дата старта правится только в наборе. */
  isStartEditable: boolean;
  /** Кодовое слово правится в наборе и в идущем потоке. */
  isEnrollmentKeyEditable: boolean;
}> = [
  {
    status: 'enrollment',
    isRunning: false,
    canActivate: true,
    canComplete: false,
    canArchive: false,
    isEnrolling: true,
    isDescriptionEditable: true,
    isStartEditable: true,
    isEnrollmentKeyEditable: true,
  },
  {
    status: 'active',
    isRunning: true,
    canActivate: false,
    canComplete: true,
    canArchive: false,
    isEnrolling: false,
    isDescriptionEditable: true,
    isStartEditable: false,
    isEnrollmentKeyEditable: true,
  },
  {
    status: 'completed',
    isRunning: false,
    canActivate: false,
    canComplete: false,
    canArchive: true,
    isEnrolling: false,
    isDescriptionEditable: true,
    isStartEditable: false,
    isEnrollmentKeyEditable: false,
  },
  {
    status: 'archived',
    isRunning: false,
    canActivate: false,
    canComplete: false,
    canArchive: false,
    isEnrolling: false,
    isDescriptionEditable: false,
    isStartEditable: false,
    isEnrollmentKeyEditable: false,
  },
];

describe('StreamAr.canActivate', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.canActivate}`, () => {
      expect(restore(row.status).canActivate()).toBe(row.canActivate);
    });
  }
});

describe('StreamAr.canComplete', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.canComplete}`, () => {
      expect(restore(row.status).canComplete()).toBe(row.canComplete);
    });
  }
});

describe('StreamAr.isRunning', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.isRunning}`, () => {
      expect(restore(row.status).isRunning()).toBe(row.isRunning);
    });
  }
});

describe('StreamAr.canArchive', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.canArchive}`, () => {
      expect(restore(row.status).canArchive()).toBe(row.canArchive);
    });
  }
});

describe('StreamAr.isEnrolling', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.isEnrolling}`, () => {
      expect(restore(row.status).isEnrolling()).toBe(row.isEnrolling);
    });
  }
});

describe('StreamAr.isDescriptionEditable', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.isDescriptionEditable}`, () => {
      expect(restore(row.status).isDescriptionEditable()).toBe(
        row.isDescriptionEditable,
      );
    });
  }
});

describe('StreamAr.isStartEditable', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.isStartEditable}`, () => {
      expect(restore(row.status).isStartEditable()).toBe(row.isStartEditable);
    });
  }
});

describe('StreamAr.isEnrollmentKeyEditable', () => {
  for (const row of matrix) {
    it(`статус ${row.status} → ${row.isEnrollmentKeyEditable}`, () => {
      expect(restore(row.status).isEnrollmentKeyEditable()).toBe(
        row.isEnrollmentKeyEditable,
      );
    });
  }
});
