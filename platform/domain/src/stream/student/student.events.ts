import { EventDef, F } from 'dmg-core';
import * as v from 'valibot';
import { MODULE_OUTCOMES } from './student.state';

/**
 * События студента потока. Публикует UoW агрегата `StudentAr`; уведомления
 * о бездействии — Job `inactivitySweep` (адресатов и тексты определяет бот).
 */
export const StudentEvents = EventDef.define('stream.student', {
  enrolled: {
    label: 'Студент зачислен',
    description:
      'Пользователь зачислен на поток. Курс модуля потребитель резолвит через модуль курсов.',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('пользователя'),
      streamId: F.uuid('потока'),
      moduleId: F.uuid('модуля потока'),
    }),
  },
  completed: {
    label: 'Студент завершил модуль потока',
    description:
      'Ментор впервые поставил исход модуля: пройден (advanced), пройден, но не освоен (not_advanced) или не пройден (unfinished). Смена исхода события не даёт — сообщение об итоге одно. Потребители — окна отзывов о судьбе студента.',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('пользователя'),
      streamId: F.uuid('потока'),
      moduleId: F.uuid('завершённого модуля'),
      outcome: F.picklist(MODULE_OUTCOMES, 'исхода завершения'),
    }),
  },
  programFinished: {
    label: 'Студент прошёл программу модуля',
    description:
      'Студент сам отметил последний шаг программы потока — пора поставить исход. Зачёт шагов синхронизацией контента события не даёт. Потребитель — уведомление ментору.',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('пользователя'),
      streamId: F.uuid('потока'),
    }),
  },
  nextPreferenceChosen: {
    label: 'Студент выбрал, что дальше',
    description:
      'Выпускник потока выбрал или сменил пожелание о следующем шаге обучения (дальше, повторить, не решил); смена исхода ментором сбрасывает выбранное в «не решил». Потребители — пересчёт оснований членства в группе студентов и желание пройти следующий или тот же модуль.',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('пользователя'),
      streamId: F.uuid('потока'),
      moduleId: F.uuid('модуля потока'),
      preference: F.picklist(
        ['wants_next', 'wants_repeat', 'undecided'],
        'пожелания о следующем шаге обучения',
      ),
    }),
  },
  abandoned: {
    label: 'Студент снят с учёбы',
    description:
      'Студент ушёл с потока: сам (self) или по решению ментора (mentor); cause — причина ухода.',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('пользователя'),
      streamId: F.uuid('потока'),
      who: F.picklist(['self', 'mentor'], 'инициатора ухода'),
      cause: F.picklist(
        ['voluntary', 'inactivity', 'by_mentor'],
        'причины ухода',
      ),
    }),
  },
  inactivityWarning: {
    label: 'Студент не занимается',
    description:
      'Студент не занимался несколько дней: предупреждение студенту (с 5-го дня, затем каждые 2 дня).',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('студента'),
      streamId: F.uuid('потока'),
      days: F.int('полных дней без активности'),
    }),
  },
  inactivityRemoveCandidate: {
    label: 'Студент — кандидат на снятие с учёбы',
    description:
      'Студент не занимался неделю и больше: уведомление ментору с предложением снять (с 7-го дня, затем каждые 2 дня).',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('студента'),
      streamId: F.uuid('потока'),
      days: F.int('полных дней без активности'),
      wasWarned: F.boolean('студенту ранее отправлялись предупреждения'),
    }),
  },
  leftGroup: {
    label: 'Студент ушёл из группы студентов',
    description:
      'Студент покинул группу студентов школы (вышел сам или исключён администратором группы). Статус записи не меняется: уход из группы — не уход с потока.',
    payload: v.object({
      streamId: F.uuid('потока'),
      studentId: F.uuid('записи студента'),
      userId: F.uuid('пользователя'),
    }),
  },
  alumniRemoved: {
    label: 'Выпускника убрали из группы студентов',
    description:
      'Организатор школы при пересмотре выпускников убрал запись из группы: основания у неё больше нет. Потребитель — реакция исключения из сообщества.',
    payload: v.object({
      studentId: F.uuid('записи студента'),
      userId: F.uuid('пользователя'),
      streamId: F.uuid('потока'),
    }),
  },
});
