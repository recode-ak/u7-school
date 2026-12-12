import type {
  QuestionnaireAr,
  QuestionnaireState,
} from '@o-scl/domain/questionnaire';
import type { Timestamp } from 'dmg-core';
import type { Repository } from 'dmg-core/app';

/** Вид анкеты, который отбирают выборки. */
export type QuestionnaireKind = QuestionnaireState['kind'];

/** Условия отбора простаивающих незавершённых анкет: порог простоя на момент `at`. */
export type QuestionnaireIdle = {
  readonly idleMs: number;
  readonly at: Timestamp;
  readonly kinds?: readonly QuestionnaireKind[];
};

/** Необязательные условия выборки анкет респондента; заданные объединяются по «и». */
export type QuestionnaireFilter = {
  readonly status?: QuestionnaireState['status'];
  readonly kind?: QuestionnaireKind;
  /** `ownerInfo.courseId` — известный ключ владельца; прочее модуль не толкует. */
  readonly courseId?: string;
};

/** Порт репозитория анкет: принимает и возвращает Ar (API-03). */
export type QuestionnaireRepo = Repository<QuestionnaireAr> & {
  /** Анкета по UUID. */
  findById(uuid: string): Promise<QuestionnaireAr | undefined>;

  /** Анкеты респондента по фильтру в порядке файла. */
  findByRespondent(
    userId: string,
    filter?: QuestionnaireFilter,
  ): Promise<QuestionnaireAr[]>;

  /** Незавершённые анкеты (приглашённые и заполняемые) с простоем не меньше порога. */
  findIdle(params: QuestionnaireIdle): Promise<QuestionnaireAr[]>;

  /** Анкеты в работе (`in_progress`) выбранных видов; видов нет — всех. */
  findInProgress(
    kinds?: readonly QuestionnaireKind[],
  ): Promise<QuestionnaireAr[]>;
};
