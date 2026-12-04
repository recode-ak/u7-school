import { JobDef } from 'dmg-core';
import { GroupSetupArDef } from '../group-setup.ar';
import { GroupSetupEvents } from '../group-setup.events';

/** Сутки, мс: между проверками группы, пока бот работает. */
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Проверка группы студентов: при старте бота и раз в сутки читает настройки
 * группы через порт бота (форум, история для новых участников) и отмечает итог
 * в записи школы. С проблемами — событие `problemsFound`: напоминание
 * организаторам и предупреждение в лог, пока группу не поправят. Порт не
 * привязан (скрипты, сборка без бота) — прогон пуст.
 */
export const CheckStudentGroupJobDef = JobDef.define({
  name: 'checkStudentGroup',
  label: 'Проверить настройки группы студентов',
  description:
    'При старте и раз в сутки проверяет, что группа студентов — форум и история открыта новым участникам; проблемы — событие для организаторов.',
  schedule: { kind: 'interval', intervalMs: DAY_MS, runAtStart: true },
  scans: [GroupSetupArDef],
  emits: [GroupSetupEvents.problemsFound],
});
