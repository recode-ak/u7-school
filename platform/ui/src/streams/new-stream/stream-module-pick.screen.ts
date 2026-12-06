import { ListModulesUcDef } from '@u7-scl/domain/course/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { MentorStreamsScreenDef } from '../../mentoring/my-streams/mentor-streams.screen';
import { StreamCreateScreenDef } from './stream-create.screen';

const MODULE_JS = 'e1a2b3c4-7777-4a5b-8c6d-7e8f90a1b207';
const MODULE_REACT = 'e1a2b3c4-8888-4a5b-8c6d-7e8f90a1b208';

/**
 * Выбор модуля для нового потока: опубликованные модули строками, «Обновить
 * список» перечитывает их. Статус модуля — из ответа `ListModulesUcDef`
 * (`status: 'published'`), экран его не пересчитывает (D-72). Пустой список —
 * не пустой экран: «Выбрать модуль» отключена с причиной, обновление и выход
 * живы. Выход «Мои потоки» принимает мост старого механизма.
 *
 * @see ./new-stream.story.ts
 */
export const StreamModulePickScreenDef = ScreenDef.define({
  name: 'streamModulePick',
  label: '📦 Модуль потока',
  description:
    'Опубликованные модули курсов строками: выбор модуля ведёт на форму нового потока; список можно обновить, выйти — к «Моим потокам».',
  hint: 'Выбери модуль, по которому откроется поток',
  params: v.strictObject({}),
  reads: [ListModulesUcDef],
  data: v.object({
    modules: v.pipe(
      v.array(
        v.object({
          moduleId: F.uuid('модуля строки'),
          label: v.pipe(
            v.string(),
            v.description('Подпись строки: название модуля'),
          ),
        }),
      ),
      v.description(
        'Опубликованные модули — строки и кнопки перехода; пусто — модулей нет',
      ),
    ),
  }),
  actions: {
    pick: {
      label: 'Выбрать модуль',
      description: 'Форма нового потока по модулю из строки списка.',
      hint: 'Выбери модуль — поток возьмёт из него описание и правила',
      input: v.object({ moduleId: F.uuid('модуля из строки списка') }),
      row: { list: 'modules', key: 'moduleId', label: 'label' },
      to: (): readonly AnyScreenDef[] => [StreamCreateScreenDef],
    },
    refresh: {
      label: '🔄 Обновить список',
      description: 'Перечитывает опубликованные модули.',
      hint: 'Перечитать список модулей',
    },
    myStreams: {
      label: '📋 Мои потоки',
      description: 'Список потоков ментора.',
      hint: 'Вернуться к списку своих потоков',
      to: (): readonly AnyScreenDef[] => [MentorStreamsScreenDef],
    },
  },
  examples: {
    modules: {
      label: 'Есть модули',
      description: 'Два опубликованных модуля: строки и «Обновить список».',
      params: {},
      data: {
        modules: [
          { moduleId: MODULE_JS, label: 'Fullstack JavaScript' },
          { moduleId: MODULE_REACT, label: 'React с нуля' },
        ],
      },
    },
    empty: {
      label: 'Модулей нет',
      description:
        'Опубликованных модулей нет: «Выбрать модуль» отключена с причиной, обновление и выход доступны.',
      params: {},
      data: { modules: [] },
    },
  },
});
