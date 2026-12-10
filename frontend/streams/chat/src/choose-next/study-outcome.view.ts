import { ModuleOutcomeWords } from '@u7-scl/fe-app';
import { StudyOutcomeNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** Заголовок и поздравление последнего модуля: приглашать решить некуда. */
const LAST_MODULE = {
  label: '🎉 Курс пройден',
  body: (streamTitle: string): string =>
    `Ты прошёл всю программу курса в потоке «${streamTitle}». Поздравляем!`,
};

/** Текст итога по исходу: исход зафиксирован на момент события. */
const TEXTS = {
  advanced: (streamTitle: string): string =>
    `Модуль в потоке «${streamTitle}» ${ModuleOutcomeWords.of('advanced')}. Реши, что дальше: учиться дальше или повторить.`,
  not_advanced: (streamTitle: string): string =>
    `Модуль в потоке «${streamTitle}» ${ModuleOutcomeWords.of('not_advanced')}. Повторить его можно кнопкой «🤔 Что дальше?»: выбери «Хочу повторить».`,
  unfinished: (streamTitle: string): string =>
    `Модуль в потоке «${streamTitle}» ${ModuleOutcomeWords.of('unfinished')}. Начать заново можно кнопкой «🤔 Что дальше?»: выбери «Хочу повторить».`,
};

/**
 * «🎓 Итог по модулю» студенту: один тип сообщения на три исхода, текст — по
 * `outcome` события. «Дальше» предлагает только итог «пройден»; у остальных
 * единственный путь — «Хочу повторить». Последний модуль курса поздравляет
 * вместо приглашения решить. Кнопка «🤔 Что дальше?» — ссылка кода, не текст.
 */
export const StudyOutcomeView = NotificationPresenter.for(
  StudyOutcomeNotificationDef,
  (data) => {
    const lastModule =
      data.outcome === 'advanced' && data.isLastModule === true;
    const label = lastModule
      ? LAST_MODULE.label
      : StudyOutcomeNotificationDef.label;
    const body = lastModule
      ? LAST_MODULE.body(data.streamTitle)
      : TEXTS[data.outcome](data.streamTitle);
    return [label, body].join('\n\n');
  },
);
