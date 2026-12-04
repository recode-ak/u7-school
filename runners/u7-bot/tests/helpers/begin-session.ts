import {
  StartSessionUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { TestApp } from './test-app';

/**
 * Мост до Ф4 трека study-time: на экране шага пока нет кнопки «Начать
 * занятие»; удалить с переводом сценариев. Открывает занятие студента от его
 * имени — шаг отмечается только внутри занятия.
 */
export async function beginSession(
  app: TestApp,
  args: { studentTelegramId: number; streamId: string; studentId: string },
): Promise<void> {
  const caller = await app.userByTelegramId(args.studentTelegramId);
  expectOk(
    await app.apiApp.dispatch(
      StreamModuleDef,
      StartSessionUcDef.command({
        streamId: args.streamId,
        studentId: args.studentId,
      }),
      caller,
      testTrace(),
    ),
  );
}
