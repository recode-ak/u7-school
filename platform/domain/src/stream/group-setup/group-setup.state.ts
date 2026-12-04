import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';
import { GROUP_SETUP_PROBLEMS } from './group-setup.const';

/** Проблема настройки группы студентов (`GROUP_SETUP_PROBLEMS`). */
export const GroupSetupProblemVo = v.pipe(
  v.picklist(GROUP_SETUP_PROBLEMS),
  v.description(
    'Проблема настройки группы студентов: notForum — нет тем, hiddenHistory — история скрыта от новичков',
  ),
);

/**
 * Entity настройки группы студентов: одна запись на школу, в ней итог
 * последней проверки группы. Записи без полей читаются: нет `updatedAt` →
 * `createdAt`, нет `version` → 0 (D-36).
 */
export const GroupSetupState = v.object({
  ...BaseEntityFields,
  problems: v.pipe(
    v.array(GroupSetupProblemVo),
    v.description('Что нашла последняя проверка группы; пусто — всё в порядке'),
  ),
  checkedAt: v.optional(F.timestamp('последней проверки группы')),
});

export type GroupSetupState = v.InferOutput<typeof GroupSetupState>;
