import { describe, expect, test } from 'bun:test';
import { StreamDetailsScreenDef } from '@u7-scl/ui';
import { RuntimeKit } from 'dmg-ui/testing/fixtures';
import {
  StreamsWorld,
  streamId,
  streamOf,
  subjectContext,
} from '../streams-world.test-kit';

// Код деталей потока: в данных — название и только заполненные поля;
// заглушку «пока не добавлено» рисует представление по их отсутствию.

const open = (world: StreamsWorld, id = streamId(1)) =>
  world
    .kit()
    .runtime.open(
      StreamDetailsScreenDef.at({ streamId: id }),
      RuntimeKit.options(subjectContext()),
    );

describe('детали потока', () => {
  test('все пять полей заполнены — все в данных', async () => {
    const world = new StreamsWorld().withStream(
      streamOf(1, {
        goal: 'Цель',
        result: 'Результат',
        rules: 'Правила',
        targetAudience: 'Аудитория',
        additional: 'Дополнительно',
      }),
    );

    const screen = await open(world);

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      goal: 'Цель',
      result: 'Результат',
      rules: 'Правила',
      targetAudience: 'Аудитория',
      additional: 'Дополнительно',
    });
  });

  test('часть полей пуста или не задана — в данных только заполненные', async () => {
    const world = new StreamsWorld().withStream(
      streamOf(1, { goal: 'Цель', rules: '', additional: 'Дополнительно' }),
    );

    const screen = await open(world);

    expect(screen.view().data).toStrictEqual({
      title: 'Поток 1',
      goal: 'Цель',
      additional: 'Дополнительно',
    });
  });

  test('ни одного поля — в данных одно название', async () => {
    const screen = await open(new StreamsWorld().withStream(streamOf(1)));

    expect(screen.view().data).toStrictEqual({ title: 'Поток 1' });
  });

  test('поток не найден — экран закрыт отказом с кодом потока', async () => {
    const screen = await open(
      new StreamsWorld().withStream(streamOf(1)),
      streamId(9),
    );

    expect(screen.view()).toMatchObject({
      status: 'refused',
      refusal: { code: 'STREAM_NOT_FOUND' },
    });
  });
});
