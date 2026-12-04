import {
  GetModulePlaceUcDef,
  GetModuleUcDef,
} from '@u7-scl/domain/course/contract';
import {
  GetGroupInviteUcDef,
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  type ModuleOutcome,
  StudentErrors,
  type StudentStatus,
} from '@u7-scl/domain/stream/contract';
import {
  STREAM_NEXT_TEXTS,
  StreamCardScreenDef,
  StreamNextScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';
import type { StreamsSubject } from '../shared/streams-subject';

type Next = typeof StreamNextScreenDef;

type Preference = 'wants_next' | 'wants_repeat' | 'undecided';

/** Подпись исхода у завершённой записи: у каждого из трёх итогов — своя (Д-2). */
const CHOICE_NOTES: Record<ModuleOutcome, string> = {
  advanced: STREAM_NEXT_TEXTS.advanced,
  not_advanced: STREAM_NEXT_TEXTS.notAdvanced,
  unfinished: STREAM_NEXT_TEXTS.unfinished,
};

/**
 * Итог модуля ли статус записи: у завершённой записи статус — один из трёх
 * исходов (Д-2), у остальных — зачисление, учёба или уход. Ключи таблицы
 * подписей и есть перечень итогов.
 */
function isModuleOutcome(status: StudentStatus): status is ModuleOutcome {
  return status in CHOICE_NOTES;
}

/** Тот же адрес — экран остаётся и перечитывает данные. */
const stay = ({
  params,
}: {
  readonly params: { readonly streamId: string };
}): Transition => StreamNextScreenDef.at({ streamId: params.streamId });

/** Шаг выбора: литерал ставит код, человек его не вводит. */
const choose = (preference: Preference) => ({
  command: ({
    params,
  }: {
    readonly params: { readonly streamId: string };
  }) => ({
    streamId: params.streamId,
    preference,
  }),
  done: stay,
  caught: stay,
});

/**
 * Код «Что дальше?»: исход записи и выбор — из `GetStudentInStreamUcDef`,
 * название потока и день удаления темы — из `GetStreamUcDef`, следующий
 * модуль курса у прошедшего — из `GetModulePlaceUcDef` и `GetModuleUcDef`. Доступность действий берётся из
 * флагов данных, которые `load` выставляет по исходу (D-72): «дальше» — у
 * прошедшего, «повторить» и «не решил» — у любого завершившего. Подпись
 * исхода — из таблицы трёх итогов (Д-2), у завершённой записи она есть
 * всегда. Отказ
 * домена из-за сменившегося исхода перехватывается и перечитывает экран.
 * Ссылка школы в группу студентов (`GetGroupInviteUcDef`) — только после
 * выбора «дальше» или «повторить».
 *
 * @see ./stream-next.scode.test.ts
 */
export class StreamNextScreenCode extends ScreenCode<Next, StreamsSubject> {
  override readonly actions: Partial<ActionSteps<Next, StreamsSubject>> = {
    wantsNext: choose('wants_next'),
    wantsRepeat: choose('wants_repeat'),
    undecided: choose('undecided'),
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<
    AvailabilityFns<Next, StreamsSubject>
  > = {
    wantsNext: ({ data }) => {
      if (data.canChooseNext) return Availability.yes();
      return data.canChooseRepeat
        ? Availability.disabled(StudentErrors.NEXT_NOT_ALLOWED.label)
        : Availability.hidden();
    },
    wantsRepeat: ({ data }) =>
      data.canChooseRepeat ? Availability.yes() : Availability.hidden(),
    undecided: ({ data }) =>
      data.canChooseRepeat ? Availability.yes() : Availability.hidden(),
  };

  override async load({
    params,
    read,
  }: LoadContext<Next, StreamsSubject>): Promise<
    Result<DataOf<Next>, DomainError>
  > {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const own = await read(GetStudentInStreamUcDef, {
      streamId: params.streamId,
    });
    if (!own.ok) return own;

    const streamTitle = stream.value.title;
    const student = own.value.student;
    // Исход и «прошёл» — ответы домена, экран их не пересчитывает (D-72)
    const category = student?.outcome.category;
    const advanced = student?.passed === true;
    const outcome =
      student !== undefined && isModuleOutcome(student.status)
        ? student.status
        : undefined;
    const flags = {
      canChooseNext: advanced,
      canChooseRepeat: outcome !== undefined,
    };

    if (outcome !== undefined && student !== undefined) {
      const preference = student.completionDetails?.nextPreference;
      // Вход в группу — после выбора «дальше» или «повторить»; ссылку отдаёт домен при основании
      const groupInviteUrl =
        preference === 'wants_next' || preference === 'wants_repeat'
          ? await this.inviteUrl(read)
          : undefined;
      const { topicRemovalDay } = stream.value;
      return ok({
        streamTitle,
        choiceNoteLabel: CHOICE_NOTES[outcome],
        ...(advanced ? await this.nextModule(read, stream.value.moduleId) : {}),
        ...(topicRemovalDay === undefined ? {} : { topicRemovalDay }),
        ...(preference === undefined
          ? {}
          : { preferenceLabel: STREAM_NEXT_TEXTS.preference[preference] }),
        ...(groupInviteUrl === undefined ? {} : { groupInviteUrl }),
        ...flags,
      });
    }
    return ok({
      streamTitle,
      noteLabel: StreamNextScreenCode.noteFor(category),
      ...flags,
    });
  }

  /**
   * Следующий модуль курса для «дальше»: название — на него придёт
   * приглашение, или признак последнего модуля. Отказ чтения — ни того, ни
   * другого: строка «дальше» говорит о следующем модуле без названия.
   */
  private async nextModule(
    read: LoadContext<Next, StreamsSubject>['read'],
    moduleId: string,
  ): Promise<{ nextModuleTitle?: string; isLastModule?: true }> {
    const place = await read(GetModulePlaceUcDef, { moduleId });
    if (!place.ok) return {};
    const nextModuleId = place.value?.nextModuleId;
    if (nextModuleId === undefined) return { isLastModule: true };
    const next = await read(GetModuleUcDef, { moduleId: nextModuleId });
    return next.ok ? { nextModuleTitle: next.value.title } : {};
  }

  /** Ссылка школы в группу студентов; отказ чтения — как «ссылки нет». */
  private async inviteUrl(
    read: LoadContext<Next, StreamsSubject>['read'],
  ): Promise<string | undefined> {
    const invite = await read(GetGroupInviteUcDef, {});
    return invite.ok ? invite.value.inviteUrl : undefined;
  }

  /** Строка-причина, почему выбирать нечего: запись не завершена, снята или её нет. */
  private static noteFor(category: string | undefined): string {
    if (category === undefined) return STREAM_NEXT_TEXTS.nobody;
    return category === 'abandoned'
      ? STREAM_NEXT_TEXTS.left
      : STREAM_NEXT_TEXTS.studying;
  }
}
