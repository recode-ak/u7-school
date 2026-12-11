import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TEST_SCHOOL } from '@u7-scl/assembly';
import { ListMyTasksUcDef, TaskModuleDef } from '@u7-scl/domain/task/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import type { BotChatLine } from 'dmg-ui/tg-bot/testing';
import { BotWorld } from '../helpers/bot-world';
import { waitUntil } from '../helpers/wait-until';
import { CORE_EDUCATION_WORLD, type WorldDefinition } from '../worlds';

// «Мои задачи» организатора на `dmg-ui`. Путь, которого нет ниже: заявка в
// группу студентов сквозь настоящие реакции потоков и модуль задач открывает
// дело у каждого организатора (кнопка меню с числом, `/tasks`), решение на
// карточке уходит в Telegram ровно одним `approveChatJoinRequest` и
// закрывает дело у всех организаторов.
// Граница: тексты — снимки примеров `myTasks` и `homeMenu`, ветки карточки
// (листание, «уже решено», незнакомое дело, подтверждение «Отклонить») — код
// экрана (`my-tasks.scode.test.ts`), гонку двух организаторов держит
// `REQUEST_NOT_PENDING` домена и перехват экрана. Реакции потоков, которые
// открывают и закрывают дела, идут после события без порядка с беседой: тест
// дожидается их явно, а экран решившего от них не зависит — задачу решённого
// дела код экрана не показывает, даже если реакция её ещё не закрыла (это
// держит `my-tasks.scode.test.ts`). Группа студентов —
// `TEST_SCHOOL.studentGroup.id`.

const STUDENT_GROUP = TEST_SCHOOL.studentGroup.id;

const ORGANIZER_A_TG = 1099; // «Ольга» — организатор школы мира `core-education`
const ORGANIZER_B_TG = 1031; // «Бахыт» — второй организатор школы
const ASKAR_TG = 424_242; // «Аскар», ник askar_zh: зарегистрирован, оснований в группе нет

const TASKS_BUTTON = '📋 Мои задачи (1)';
const APPROVE = '✅ Принять заявку';
const APPROVED = '✅ Заявка принята: Аскар';
const NOTHING = 'Ничего не ждёт твоего решения';
const MENU_TASKS = '📋 Мои задачи';
/** Ожидание «больше ничего не придёт» — у подставного Telegram нет события «тишина». */
const QUIET_MS = 200;

/** Мир `core-education` плюс второй организатор школы и Аскар без оснований. */
const TASKS_WORLD: WorldDefinition = {
  ...CORE_EDUCATION_WORLD,
  name: 'core-education-tasks',
  description:
    'Мир с двумя организаторами школы и человеком без оснований войти в группу студентов',
  organizers: [...(CORE_EDUCATION_WORLD.organizers ?? []), 'organizer-b'],
  persons: [
    ...(CORE_EDUCATION_WORLD.persons ?? []),
    {
      key: 'organizer-b',
      name: 'Бахыт',
      telegramId: ORGANIZER_B_TG,
      roles: ['GUEST'],
      registeredAt: 'T-90d',
    },
    {
      key: 'askar',
      name: 'Аскар',
      telegramId: ASKAR_TG,
      roles: ['GUEST'],
      registeredAt: 'T-3d',
      nick: 'askar_zh',
    },
  ],
};

/** Сколько дел ждёт человека `tg`: чтение модуля задач мимо беседы. */
const openTasksOf = async (world: BotWorld, tg: number): Promise<number> =>
  expectOk(
    await world.app.apiApp.dispatch(
      TaskModuleDef,
      ListMyTasksUcDef.command({}),
      await world.app.userByTelegramId(tg),
      testTrace(),
    ),
  ).total;

const labelsOf = (line: BotChatLine): string[] =>
  line.keyboard.flat().map((button) => button.text);

/** Ответы Telegram на заявку Аскара в группу студентов. */
const approvalsOf = (world: BotWorld) =>
  world.api.journal.filter(
    (call) =>
      call.method === 'approveChatJoinRequest' &&
      String(call.params.chat_id) === String(STUDENT_GROUP) &&
      call.params.user_id === ASKAR_TG,
  );

describe('«Мои задачи»: заявка в группу у двух организаторов (BotWorld)', () => {
  let world: BotWorld;

  const organizerA = () => world.person(ORGANIZER_A_TG);
  const organizerB = () => world.person(ORGANIZER_B_TG);

  beforeEach(async () => {
    world = await BotWorld.create('tasks-e2e', { world: TASKS_WORLD });
  });

  afterEach(async () => {
    await world.cleanup();
  });

  test('заявка → дело в меню и в /tasks у организатора; «Принять заявку» → approveChatJoinRequest ровно один, итог и «Ничего не ждёт»; у второго организатора дело ушло', async () => {
    await world.receive(world.updates.joinRequest(STUDENT_GROUP, ASKAR_TG));
    await waitUntil(async () => (await openTasksOf(world, ORGANIZER_A_TG)) > 0);

    await organizerA().say('/start');
    expect(labelsOf(organizerA().last())).toContain(TASKS_BUTTON);

    await organizerA().say('/tasks');
    expect(organizerA().last().text).toContain('Аскар');
    await organizerA().press(APPROVE);
    await waitUntil(() => approvalsOf(world).length > 0);
    await Bun.sleep(QUIET_MS);

    expect(approvalsOf(world)).toHaveLength(1);
    expect(organizerA().last().text).toContain(APPROVED);
    expect(organizerA().last().text).toContain(NOTHING);

    await waitUntil(
      async () => (await openTasksOf(world, ORGANIZER_B_TG)) === 0,
    );
    await organizerB().say('/tasks');
    expect(organizerB().last().text).toContain(NOTHING);
    await organizerB().say('/start');
    expect(
      labelsOf(organizerB().last()).some((label) =>
        label.startsWith(MENU_TASKS),
      ),
    ).toBe(false);
  });
});
