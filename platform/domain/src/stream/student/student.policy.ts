import type { UserAr } from '@u7-scl/domain/user/contract';
import { PolicyDef, type ReadonlyAr, Rule } from 'dmg-core';
import type { StreamAr } from '../stream/stream.ar';
import type { StudentAr } from './student.ar';

/** Субъект прав студента: вопросы ролей — у `UserAr` (D-69). */
type StudentSubject = Pick<ReadonlyAr<UserAr>, 'uuid' | 'isAdmin'>;

/** Контекст прав на запись студента. */
export type StudentCtx = { readonly student: ReadonlyAr<StudentAr> };

/** Контекст прав ментора потока над студентом: запись и её поток. */
export type StudentStreamCtx = StudentCtx & {
  readonly stream: ReadonlyAr<StreamAr>;
};

/** Контекст прав на чтение живой записи: чью запись спрашивают. */
export type ActiveStudentCtx = { readonly userId: string };

const isSelf = Rule.of({
  name: 'isSelf',
  label: 'Сам студент',
  denyMessage:
    'Отметить шаг, вести занятие или выйти из потока может только сам студент',
  check: (subject: StudentSubject, ctx: StudentCtx) =>
    ctx.student.isOwnedBy(subject.uuid),
});

const isStreamMentor = (denyMessage: string) =>
  Rule.of({
    name: 'isStreamMentor',
    label: 'Ментор потока',
    denyMessage,
    check: (subject: StudentSubject, ctx: StudentStreamCtx) =>
      ctx.stream.isMentoredBy(subject.uuid),
  });

const isAdmin = (denyMessage: string) =>
  Rule.of({
    name: 'isAdmin',
    label: 'Администратор',
    denyMessage,
    check: (subject: StudentSubject) => subject.isAdmin(),
  });

const mentorOrAdmin = (name: string, denyMessage: string) =>
  Rule.anyOf(
    { name, label: 'Ментор потока или администратор', denyMessage },
    isStreamMentor(denyMessage),
    isAdmin(denyMessage),
  );

const mentorOnly = (name: string, denyMessage: string) =>
  Rule.anyOf(
    { name, label: 'Ментор потока', denyMessage },
    isStreamMentor(denyMessage),
  );

const isActiveSelf = Rule.of<StudentSubject, ActiveStudentCtx>({
  name: 'isActiveSelf',
  label: 'Сам пользователь',
  denyMessage: 'Недостаточно прав для чтения записи студента',
  check: (subject, ctx) => subject.uuid === ctx.userId,
});

/**
 * Права на студента. Завершать шаг, вести занятие и выходить из потока может
 * сам студент (`isSelf`; в legacy шаг не проверялся). Указывать исход,
 * снимать с учёбы — ментор потока студента или администратор; решать по заявке
 * в идущий поток и возвращать выбывшего — только ментор потока (админ не
 * решает: ментор иначе не узнал бы об этом). Живую запись
 * читает сам пользователь или администратор (`canReadActive`; прочие запросы
 * чтения — `allowAll`).
 */
export const StudentPolicy = PolicyDef.define({
  name: 'student',
  label: 'Права на студентов',
  description:
    'Кто завершает шаги, ведёт занятие и выходит из потока — сам студент; кто указывает исход и снимает с учёбы — ментор потока или администратор; кто решает по заявке в поток и возвращает выбывшего — только ментор потока.',
  rules: {
    isSelf,
    canReadActive: Rule.anyOf(
      {
        name: 'canReadActive',
        label: 'Свой пользователь или администратор',
        denyMessage: 'Недостаточно прав для чтения записи студента',
      },
      isActiveSelf,
      isAdmin('Недостаточно прав для чтения записи студента'),
    ),
    canComplete: mentorOrAdmin(
      'canComplete',
      'Недостаточно прав для завершения студента',
    ),
    canMarkAbandoned: mentorOrAdmin(
      'canMarkAbandoned',
      'Недостаточно прав для снятия студента с учёбы',
    ),
    canDecideRequest: mentorOnly(
      'canDecideRequest',
      'Недостаточно прав для решения по заявке',
    ),
    canReinstate: mentorOnly(
      'canReinstate',
      'Недостаточно прав для возврата студента в поток',
    ),
  },
});
