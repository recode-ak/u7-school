import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { F } from 'dmg-core';
import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';

const STREAM = 'e1a2b3c4-2222-4a5b-8c6d-7e8f90a1b202';

/**
 * Детали потока: цель, результат, правила, аудитория и дополнительные
 * сведения. Все поля — готовый ответ `GetStreamUcDef`; показываются только
 * заполненные, ни одного — заглушка. Возврат на карточку — автокнопкой «Назад»
 * структурного перехода (D-UI-108).
 */
export const StreamDetailsScreenDef = ScreenDef.define({
  name: 'streamDetails',
  label: '📋 Детали потока',
  description:
    'Расширенная информация потока: цель, результат, правила, аудитория и дополнения; заполненные поля.',
  hint: 'Цель, результат и правила потока словами',
  params: v.strictObject({
    streamId: F.uuid('потока'),
  }),
  reads: [GetStreamUcDef],
  data: v.object({
    title: v.pipe(v.string(), v.description('Название потока')),
    goal: v.optional(
      v.pipe(v.string(), v.description('Цель обучения; пусто — строки нет')),
    ),
    result: v.optional(
      v.pipe(
        v.string(),
        v.description('Результат обучения; пусто — строки нет'),
      ),
    ),
    rules: v.optional(
      v.pipe(
        v.string(),
        v.description('Правила прохождения; пусто — строки нет'),
      ),
    ),
    targetAudience: v.optional(
      v.pipe(
        v.string(),
        v.description('Целевая аудитория; пусто — строки нет'),
      ),
    ),
    additional: v.optional(
      v.pipe(
        v.string(),
        v.description('Дополнительные сведения; пусто — строки нет'),
      ),
    ),
  }),
  examples: {
    filled: {
      label: 'Все поля заполнены',
      description: 'Каждое поле деталей заполнено — пять строк.',
      params: { streamId: STREAM },
      data: {
        title: 'Fullstack JavaScript — осень',
        goal: 'Довести до первого проекта в команде',
        result: 'Портфолио из трёх проектов и работа в команде',
        rules: 'Сдавать шаг в срок, ревью одногруппника обязательно',
        targetAudience: 'Начинающие разработчики с базой синтаксиса',
        additional: 'Нужен ноутбук и стабильный интернет',
      },
    },
    empty: {
      label: 'Пустые детали',
      description: 'Ни одного заполненного поля — заглушка вместо строк.',
      params: { streamId: STREAM },
      data: { title: 'Fullstack JavaScript — осень' },
    },
  },
});
