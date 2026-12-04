import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { enrollmentKeyChange, venueChange } from '../../shared/stream-fields';
import { StreamArDef } from '../stream.ar';
import { StreamErrors } from '../stream.errors';
import { StreamPolicy } from '../stream.policy';
import { StreamRules } from '../stream.rules';
import { StreamState } from '../stream.state';

const { entries } = StreamState;

/** Необязательный текст правки: `null` — очистить, не прислано — не менять. */
const text = (label: string) =>
  v.pipe(v.nullish(v.string()), v.description(`${label}; null — очистить`));

/**
 * D-57: `expectedVersion` — устаревшая форма не применяется молча.
 *
 * Правка потока: один UC на все изменяемые поля, «не прислано — не менять»,
 * `null` очищает необязательный текст и слово. Инвариант по статусу (что
 * можно менять) — в `StreamAr.edit`; здесь только «правку делает ментор
 * потока, организатор школы или администратор» и «старт не в прошлом» на
 * изменённый старт.
 */
export const EditStreamUcDef = UseCaseDef.define({
  name: 'editStream',
  label: 'Изменить поток',
  description:
    'Меняет название, тексты, место, момент старта и кодовое слово потока в пределах, которые допускает его статус.',
  type: 'command',
  aggregate: StreamArDef,
  callers: ['user'],
  visible: true,
  policy: StreamPolicy.rules.canEdit,
  rules: [StreamRules.rules.startNotInPast],
  input: v.object({
    streamId: entries.uuid,
    title: v.optional(entries.title),
    description: v.optional(entries.description),
    goal: text('Цель обучения'),
    result: text('Результат обучения'),
    rules: text('Правила прохождения'),
    targetAudience: text('Целевая аудитория'),
    additional: text('Дополнительные материалы'),
    venue: venueChange,
    startDate: v.optional(entries.startDate),
    enrollmentKey: enrollmentKeyChange,
    expectedVersion: F.expectedVersion('потока'),
  }),
  output: v.object({
    changed: F.boolean('Правка что-то изменила'),
  }),
  errors: [
    StreamErrors.NOT_FOUND,
    StreamErrors.START_IN_PAST,
    StreamErrors.ENROLLMENT_FIELDS_LOCKED,
    StreamErrors.ARCHIVED_READONLY,
  ],
});
