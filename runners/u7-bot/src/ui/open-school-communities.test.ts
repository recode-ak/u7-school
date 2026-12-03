import { describe, expect, mock, test } from 'bun:test';
import type { CommunitySignal } from 'dmg-ui/chat-ui';
import { OpenSchoolCommunities } from './open-school-communities';

// Приём сигналов двух сообществ школы: исполнитель выбирает манифест только по
// виду сигнала, поэтому группа студентов — отдельная `Communities`, а класс
// смотрит на handle группы. Повтор ухода в группе студентов он отсеивает:
// аккаунт в цикле «вышел/вошёл» иначе писал бы живые данные на каждый уход.
// Повтор вступления проходит всегда: домен идемпотентен.

const STUDENT_HANDLE = '-100987654321';
const SCHOOL_HANDLE = '-100123456789';
const FOREIGN_HANDLE = '-100777777777';

const signal = (
  community: string,
  kind: CommunitySignal['kind'] = 'joined',
  id = '1',
): CommunitySignal => ({ id, kind, community, member: '1003' });

/** Исполнители на подставках: принятые сигналы и подписки реакций записаны. */
const rig = () => {
  const schoolSeen: CommunitySignal[] = [];
  const studentSeen: CommunitySignal[] = [];
  const off = mock(() => undefined);
  const start = mock(() => off);
  const communities = new OpenSchoolCommunities({
    school: {
      receive: async (one: CommunitySignal) => {
        schoolSeen.push(one);
      },
    },
    students: {
      receive: async (one: CommunitySignal) => {
        studentSeen.push(one);
      },
      start,
    },
    studentGroup: STUDENT_HANDLE,
  });
  return { communities, schoolSeen, studentSeen, start, off };
};

describe('OpenSchoolCommunities: приём сигнала по handle', () => {
  test('сигнал группы студентов — исполнителю группы студентов, школьный не вызван', async () => {
    const { communities, schoolSeen, studentSeen } = rig();
    const one = signal(STUDENT_HANDLE);

    await communities.receive(one);

    expect(studentSeen).toEqual([one]);
    expect(studentSeen[0]).toBe(one);
    expect(schoolSeen).toEqual([]);
  });

  test('сигнал группы сообщества школы — школьному исполнителю', async () => {
    const { communities, schoolSeen, studentSeen } = rig();
    const one = signal(SCHOOL_HANDLE);

    await communities.receive(one);

    expect(schoolSeen[0]).toBe(one);
    expect(studentSeen).toEqual([]);
  });

  test('чужая группа — школьному исполнителю: unknownCommunity пишет он, как раньше', async () => {
    const { communities, schoolSeen, studentSeen } = rig();
    const one = signal(FOREIGN_HANDLE);

    await communities.receive(one);

    expect(schoolSeen[0]).toBe(one);
    expect(studentSeen).toEqual([]);
  });

  test.each([
    ['соседний id', '-100987654322'],
    ['id с обратным знаком', '100987654321'],
    ['пустой handle', ''],
  ])(
    'handle сравнивается точно: %s — школьному исполнителю',
    async (_, handle) => {
      const { communities, schoolSeen, studentSeen } = rig();

      await communities.receive(signal(handle));

      expect(schoolSeen).toHaveLength(1);
      expect(studentSeen).toEqual([]);
    },
  );

  test('повтор вступления участника группы студентов проходит: домен идемпотентен', async () => {
    const { communities, studentSeen } = rig();
    const first = signal(STUDENT_HANDLE, 'joined', '1');
    const again = signal(STUDENT_HANDLE, 'joined', '2');

    await communities.receive(first);
    await communities.receive(again);

    expect(studentSeen).toEqual([first, again]);
  });

  test('повтор ухода участника группы студентов в окне — отсеян', async () => {
    const { communities, studentSeen } = rig();
    const first = signal(STUDENT_HANDLE, 'left', '1');
    const again = signal(STUDENT_HANDLE, 'left', '2');

    await communities.receive(first);
    await communities.receive(again);

    expect(studentSeen).toEqual([first]);
  });

  test('школьный исполнитель повторов не отсеивает: два выхода одного участника проходят', async () => {
    const { communities, schoolSeen } = rig();

    await communities.receive(signal(SCHOOL_HANDLE, 'left', '1'));
    await communities.receive(signal(SCHOOL_HANDLE, 'left', '2'));

    expect(schoolSeen).toHaveLength(2);
  });
});

describe('OpenSchoolCommunities: start и stop реакций', () => {
  test('start подписывает реакции группы студентов ровно один раз', () => {
    const { communities, start } = rig();

    communities.start();

    expect(start).toHaveBeenCalledTimes(1);
  });

  test('повторный start без stop — без нового запуска (пакет бросил бы)', () => {
    const { communities, start } = rig();

    communities.start();
    communities.start();

    expect(start).toHaveBeenCalledTimes(1);
  });

  test('stop снимает подписку; повторный stop и stop без start безопасны', () => {
    const { communities, off } = rig();

    communities.stop();
    expect(off).toHaveBeenCalledTimes(0);

    communities.start();
    communities.stop();
    communities.stop();

    expect(off).toHaveBeenCalledTimes(1);
  });

  test('start после stop подписывает заново', () => {
    const { communities, start, off } = rig();

    communities.start();
    communities.stop();
    communities.start();

    expect(start).toHaveBeenCalledTimes(2);
    expect(off).toHaveBeenCalledTimes(1);
  });
});
