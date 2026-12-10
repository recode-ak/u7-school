import { describe, expect, test } from 'bun:test';
import {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
} from '@u7-scl/ui';
import { RuntimeKit, requestTrace } from 'dmg-ui/testing/fixtures';
import {
  mentoringRow,
  movedTo,
  OWNER,
  ProfileWorld,
  studyRow,
} from '../profile-world.test-kit';

// Переключение между окнами достижений: в окне — кнопки остальных достижений
// человека, только тех, что у него есть; кнопки текущего окна нет; нажатие
// открывает первую карточку того окна с тем же `userId`. Нет других достижений —
// кнопок окон нет. Достижения считаются как в карточке: студент — есть участия,
// ментор — есть потоки, автор — есть курсы или модули. Окон два с карточками
// профиля — «Менторство» и «Авторство»; «Студенчество» — не окно профиля, а
// вход Б карточки студента `studentCard`: кнопка «study» ведёт туда с одним
// `userId`, а изнутри самой карточки студента окна — её собственные тесты
// (`student-card.scode.test.ts`). Сами окна — свои scode-тесты.

const trace = requestTrace('r-act');

/** Окна профиля: имя действия, ведущего в окно (как в карточке), и его экран. */
const WINDOWS = {
  mentoring: { def: ProfileMentoringScreenDef },
  authoring: { def: ProfileAuthoringScreenDef },
} as const;

type OpenName = keyof typeof WINDOWS;

/** Кнопки окон внутри окна: два окна профиля и вход в карточку студента. */
type WindowName = OpenName | 'study';

const OPEN_WINDOWS: readonly OpenName[] = ['mentoring', 'authoring'];
const ALL_WINDOWS: readonly WindowName[] = ['study', 'mentoring', 'authoring'];

/** Куда ведёт кнопка окна: адрес первой карточки. */
const TARGETS: Readonly<
  Record<WindowName, { screen: string; params: Record<string, unknown> }>
> = {
  study: { screen: 'studentCard', params: { userId: OWNER } },
  mentoring: {
    screen: 'profileMentoring',
    params: { userId: OWNER, page: 0 },
  },
  authoring: {
    screen: 'profileAuthoring',
    params: { userId: OWNER, page: 0 },
  },
};

/** У человека все три достижения. */
const everything = () =>
  new ProfileWorld()
    .withStudy([studyRow(1)])
    .withMentoredStreams(1)
    .withMentoring([mentoringRow(1)])
    .withCourses(1)
    .withModules(1);

/** У человека только достижение окна `only`. */
const only = (only: OpenName) => {
  const world = new ProfileWorld();
  if (only === 'mentoring') {
    return world.withMentoredStreams(1).withMentoring([mentoringRow(1)]);
  }
  return world.withCourses(1).withModules(1);
};

const open = (kit: RuntimeKit, window: OpenName) =>
  kit.runtime.open(
    WINDOWS[window].def.at({ userId: OWNER, page: 0 }),
    RuntimeKit.options(),
  );

const switchersOf = (screen: Awaited<ReturnType<typeof open>>) =>
  screen
    .view()
    .actions.map((action) => action.name)
    .filter((name) => ALL_WINDOWS.includes(name as WindowName));

describe.each([...OPEN_WINDOWS])(
  'окно «%s» — переключение на другие',
  (current) => {
    const others = ALL_WINDOWS.filter((name) => name !== current);

    test('есть все достижения — кнопки остальных окон, кнопки текущего нет', async () => {
      const screen = await open(everything().kit(), current);

      expect([...switchersOf(screen)].sort()).toEqual([...others].sort());
    });

    test.each(others)(
      '«%s» ведёт на то окно с userId человека',
      async (target) => {
        const screen = await open(everything().kit(), current);

        const outcome = await screen.act({
          action: target,
          revision: 1,
          trace,
        });

        expect(outcome).toEqual(
          movedTo(TARGETS[target].screen, TARGETS[target].params),
        );
      },
    );

    test('других достижений нет — кнопок окон нет', async () => {
      const screen = await open(only(current).kit(), current);

      expect(switchersOf(screen)).toEqual([]);
    });

    test.each(others)(
      'есть только «%s» кроме своего — одна кнопка',
      async (extra) => {
        const world = only(current);
        if (extra === 'study') world.withStudy([studyRow(1)]);
        if (extra === 'mentoring') {
          world.withMentoredStreams(1).withMentoring([mentoringRow(1)]);
        }
        if (extra === 'authoring') world.withCourses(1).withModules(1);

        const screen = await open(world.kit(), current);

        expect(switchersOf(screen)).toEqual([extra]);
      },
    );
  },
);
