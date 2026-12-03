import { allowAll, F, type OutputOf, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamArDef, StreamView } from '../stream.ar';
import { StreamErrors } from '../stream.errors';

/**
 * Поток для показа: чтение открыто всем (`allowAll`), как в legacy.
 * `canManage` — право вызывающего управлять потоком: UI по нему показывает
 * кнопки, права сам не вычисляет. `canActivate`/`canComplete`/`canArchive` —
 * право управления и допустимость перехода по Def; `isEnrolling` — поток в
 * наборе (от права не зависит). UI решает по ним, а не по `status` (D-72).
 * Флаги правки: `canEditDescription` — право правки и поток не в архиве,
 * `canEditEnrollment` — право правки и поток в наборе. `startDay` — день
 * старта по зоне школы: карточка показывает дату без времени.
 * `topicRemovalDay` — день удаления живой темы (Ф6, П-2): его называют
 * уведомления о завершении, зона виду не нужна.
 */
export const GetStreamUcDef = UseCaseDef.define({
  name: 'getStream',
  label: 'Поток',
  description:
    'Поток по идентификатору с признаками права правки, управления и допустимых переходов.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['user', 'guest', 'system'],
  visible: true,
  policy: allowAll,
  input: v.object({ streamId: F.uuid('потока') }),
  output: v.object({
    ...StreamView.entries,
    startDay: v.pipe(
      v.string(),
      v.description('День старта потока в зоне школы: ГГГГ-ММ-ДД'),
    ),
    topicRemovalDay: v.optional(
      v.pipe(
        v.string(),
        v.description(
          'День удаления темы потока в зоне школы: ГГГГ-ММ-ДД; живой темы или срока нет — поля нет',
        ),
      ),
    ),
    canManage: F.boolean('Вызывающий управляет потоком'),
    canActivate: F.boolean('Управляет потоком и его можно запустить'),
    canComplete: F.boolean('Управляет потоком и его можно завершить'),
    canArchive: F.boolean('Управляет потоком и его можно отправить в архив'),
    canEditDescription: F.boolean(
      'Вправе править тексты потока: право правки и поток не в архиве',
    ),
    canEditEnrollment: F.boolean(
      'Вправе править дату старта и кодовое слово: право правки и поток в наборе',
    ),
    isEnrolling: F.boolean('Поток в наборе: студент может записаться'),
  }),
  errors: [StreamErrors.NOT_FOUND],
});

/** Поток с правом управления. */
export type StreamWithRights = OutputOf<typeof GetStreamUcDef>;
