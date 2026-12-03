import {
  GetModuleSnapshotUcDef,
  ModuleErrors,
} from '@u7-scl/domain/course/contract';
import { UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { SchoolDayVo } from '../../school-day';
import { enrollmentKeyInput } from '../../shared/stream-fields';
import { StreamArDef } from '../stream.ar';
import { StreamErrors } from '../stream.errors';
import { StreamEvents } from '../stream.events';
import { StreamPolicy } from '../stream.policy';
import { StreamRules } from '../stream.rules';
import { StreamState } from '../stream.state';

const { entries } = StreamState;

/**
 * Создание потока — сразу в наборе. Ментор потока — субъект, школа — из
 * настроек приложения, поэтому их во входе нет; снимок контента UC берёт
 * у модуля курсов в момент создания (`getModuleSnapshot`). Старт — день
 * школы: в момент его переводит прикладной слой по зоне школы. Номер потока
 * школа выдаёт сама — во входе его нет; UC расходует следующий номер школы,
 * но в название его не подставляет, в потоке номер не хранится (Ф7а, В3).
 */
export const CreateStreamUcDef = UseCaseDef.define({
  name: 'createStream',
  label: 'Создать поток',
  description:
    'Создаёт поток по модулю курса с набором студентов, расходует следующий номер школы (UC в название его не подставляет) и фиксирует снимок контента модуля.',
  type: 'command',
  aggregate: StreamArDef,
  callers: ['user'],
  visible: true,
  policy: StreamPolicy.rules.canCreate,
  rules: [StreamRules.rules.startNotInPast],
  calls: [GetModuleSnapshotUcDef],
  input: v.object({
    title: entries.title,
    description: entries.description,
    moduleId: entries.moduleId,
    startDay: SchoolDayVo,
    goal: entries.goal,
    result: entries.result,
    rules: entries.rules,
    additional: entries.additional,
    targetAudience: entries.targetAudience,
    enrollmentKey: enrollmentKeyInput,
  }),
  output: v.object({ streamId: entries.uuid }),
  errors: [ModuleErrors.NOT_FOUND, StreamErrors.START_IN_PAST],
  emits: [StreamEvents.created],
});
