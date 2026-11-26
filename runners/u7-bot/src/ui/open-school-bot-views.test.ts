import { describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { ChatExamples, ExampleLimits } from 'dmg-ui/chat-ui/testing';
import { TELEGRAM_CAPABILITIES } from 'dmg-ui/tg-bot';
import { OpenSchoolBotCodes } from './open-school-bot-codes';
import { OpenSchoolBotViews } from './open-school-bot-views';

// CH-01 сборки представлений набора: граф `dmg-ui` 0.6.0 примеров не
// собирает (D-UI-118), лимиты меряет тест. Примеры — сборкой кода набора:
// превью отказывает сборке приложения.

describe('сборка представлений набора', () => {
  test('CH-01: примеры экранов набора в лимитах TELEGRAM_CAPABILITIES — нарушений нет', async () => {
    const examples = await ChatExamples.collect({
      set: OpenSchoolUiSetDef,
      codes: OpenSchoolBotCodes.ofSet(TEST_SCHOOL),
    });

    expect(
      new ExampleLimits(examples).check(
        OpenSchoolBotViews.ofSet(),
        TELEGRAM_CAPABILITIES,
      ),
    ).toEqual([]);
  });
});
