import * as v from 'valibot';
import { GroupInviteUrlField } from '../shared/group-invite-data';

/**
 * Готовые строки экрана «Что дальше?»: исход записи, подписи выбора и что
 * ждёт после каждой кнопки. Исход и подписи ставит код экрана, последствия
 * собирает представление (день удаления темы оно форматирует само), примеры
 * берут те же строки.
 */
export const STREAM_NEXT_TEXTS = {
  advanced: 'Модуль пройден.',
  notAdvanced:
    'Модуль пройден, но не освоен — «дальше» откроется после повторного прохождения.',
  unfinished:
    'Модуль не пройден — «дальше» откроется после повторного прохождения.',
  studying:
    'Ты ещё учишься в этом потоке — выбор появится, когда поток завершится.',
  left: 'Ты больше не учишься в этом потоке — выбирать нечего.',
  nobody: 'Ты не записан на этот поток — выбирать нечего.',
  /** Что за кнопка «👥 Войти в группу» на экране итога выбора. */
  groupAbout:
    'группа студентов школы: в ней общаются все, кто учится и учился, у каждого потока — своя тема.',
  /** Итог выбора без своего выбора: адрес открыл не выпускник или выбор снят. */
  noChoice:
    'Выбор не найден — сделать его можно в «🤔 Что дальше?» на карточке потока.',
  preference: {
    wants_next: 'Хочу учиться дальше',
    wants_repeat: 'Хочу повторить',
    undecided: 'Пока не решил',
  },
  /** Что ждёт после кнопки: группа школы и приглашение на поток (желание модуля). */
  consequence: {
    /** «Дальше»: следующий модуль курса; без названия — «следующий модуль». */
    next: (moduleTitle?: string) =>
      `останешься в группе студентов; когда откроется набор на ${moduleTitle === undefined ? 'следующий модуль' : `модуль «${moduleTitle}»`}, бот пришлёт приглашение`,
    /** «Дальше» после последнего модуля курса: приглашать некуда. */
    lastModule:
      'курс пройден: останешься в группе студентов, новый курс выбери в каталоге',
    repeat:
      'останешься в группе студентов; когда откроется набор на этот модуль, бот пришлёт приглашение',
    /** «Не решил»: в группе до удаления темы (`day` — готовая дата) или до пересмотра. */
    undecided: (day?: string) =>
      `${day === undefined ? 'в группе до пересмотра выпускников' : `в группе до ${day}, потом тема потока удалится и бот тебя исключит`}; приглашений не будет — решить можно и позже — кнопкой «🤔 Что дальше?» в сообщении об итоге модуля или на карточке потока`,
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
  nextModuleTitle: v.optional(
    v.pipe(
      v.string(),
      v.description(
        'Название следующего модуля курса: на него придёт приглашение после «дальше»; нет — модуль последний или не прочитан',
      ),
    ),
  ),
  isLastModule: v.optional(
    v.pipe(
      v.literal(true),
      v.description(
        'Модуль последний в курсе: после «дальше» приглашать некуда',
      ),
    ),
  ),
  topicRemovalDay: v.optional(
    v.pipe(
      v.string(),
      v.description(
        'День удаления темы потока в зоне школы, ГГГГ-ММ-ДД: до него «не решил» держит в группе',
      ),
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

/** Выбор выпускника после потока — литерал домена (`SetNextPreferenceUcDef`). */
export const NextPreferenceField = v.pipe(
  v.picklist(['wants_next', 'wants_repeat', 'undecided']),
  v.description('Выбор выпускника: учиться дальше, повторить, пока не решил'),
);

/**
 * Поля экрана итога выбора: поток и — у выпускника с записанным выбором —
 * выбор с тем, что из него следует (следующий модуль, срок темы, ссылка в
 * группу после «дальше» или «повторить»).
 */
export const StreamNextChosenFields = {
  streamTitle: StreamNextFields.streamTitle,
  choice: v.optional(
    v.object({
      preference: NextPreferenceField,
      nextModuleTitle: StreamNextFields.nextModuleTitle,
      isLastModule: StreamNextFields.isLastModule,
      topicRemovalDay: StreamNextFields.topicRemovalDay,
      groupInviteUrl: StreamNextFields.groupInviteUrl,
    }),
  ),
};
