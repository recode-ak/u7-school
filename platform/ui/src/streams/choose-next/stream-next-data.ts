import * as v from 'valibot';
import { GroupInviteUrlField } from '../shared/group-invite-data';

/**
 * Готовые строки экрана «Что дальше?»: пояснение по исходу записи и подписи
 * выбора. Их ставит код экрана, показывает представление, берут примеры.
 */
export const STREAM_NEXT_TEXTS = {
  advanced:
    'Модуль пройден. «Дальше» и «повторить» оставят тебя в группе студентов и после удаления темы потока, «пока не решил» — до удаления темы.',
  notAdvanced:
    'Модуль не пройден. Повторить его можно в следующем потоке: «повторить» оставит тебя в группе и после удаления темы потока, «пока не решил» — до удаления темы.',
  studying:
    'Ты ещё учишься в этом потоке — выбор появится, когда поток завершится.',
  left: 'Ты больше не учишься в этом потоке — выбирать нечего.',
  nobody: 'Ты не записан на этот поток — выбирать нечего.',
  preference: {
    wants_next: 'Хочу учиться дальше',
    wants_repeat: 'Хочу повторить',
    undecided: 'Пока не решил',
  },
} as const;

/** Поля экрана «Что дальше?»: поток, пояснение исхода, текущий выбор и что доступно. */
export const StreamNextFields = {
  streamTitle: v.pipe(v.string(), v.description('Название потока')),
  noteLabel: v.optional(
    v.pipe(
      v.string(),
      v.description(
        'Одна строка о том, почему выбирать нечего: запись не завершена, ушёл или записи нет',
      ),
    ),
  ),
  choiceNoteLabel: v.optional(
    v.pipe(
      v.string(),
      v.description('Одна строка о том, что даёт выбор: запись завершена'),
    ),
  ),
  preferenceLabel: v.optional(
    v.pipe(
      v.string(),
      v.description(
        'Текущий выбор готовой подписью; у записи без выбора подписи нет',
      ),
    ),
  ),
  canChooseNext: v.pipe(
    v.boolean(),
    v.description('«Дальше» доступно: модуль пройден'),
  ),
  canChooseRepeat: v.pipe(
    v.boolean(),
    v.description('«Повторить» и «пока не решил» доступны: запись завершена'),
  ),
  groupInviteUrl: v.optional(GroupInviteUrlField),
};
