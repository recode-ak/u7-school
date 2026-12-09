import { describe, expect, mock, test } from 'bun:test';
import type { CommunitySignal } from 'dmg-ui/chat-ui';
import { OpenSchoolCommunities } from './open-school-communities';

// Приём сигналов группы студентов: сигнал своей группы идёт исполнителю,
// любой другой — тишина (группа сообщества школы бота не касается). Повтор
// ухода в группе студентов класс отсеивает: аккаунт в цикле «вышел/вошёл»
// иначе писал бы живые данные на каждый уход. Повтор вступления проходит
// всегда: домен идемпотентен.

const STUDENT_HANDLE = '-100987654321';
const SCHOOL_HANDLE = '-100123456789';

const signal = (
  community: string,
  kind: CommunitySignal['kind'] = 'joined',
  id = '1',
): CommunitySignal => ({ id, kind, community, member: '1003' });

/** Исполнитель на подставке: принятые сигналы и подписки реакций записаны. */
const rig = () => {
  const studentSeen: CommunitySignal[] = [];
  const off = mock(() => undefined);
  const start = mock(() => off);
  const communities = new OpenSchoolCommunities({
    students: {
      receive: async (one: CommunitySignal) => {
        studentSeen.push(one);
      },
      start,
    },
    studentGroup: STUDENT_HANDLE,
  });
  return { communities, studentSeen, start, off };
};

describe('OpenSchoolCommunities: приём сигнала по handle', () => {
  test('сигнал группы студентов — исполнителю, тем же объектом', async () => {
    const { communities, studentSeen } = rig();
    const one = signal(STUDENT_HANDLE);

    await communities.receive(one);

    expect(studentSeen).toEqual([one]);
    expect(studentSeen[0]).toBe(one);
  });

  test.each([
    ['группа сообщества школы', SCHOOL_HANDLE],
    ['чужая группа', '-100777777777'],
    ['соседний id', '-100987654322'],
    ['id с обратным знаком', '100987654321'],
    ['пустой handle', ''],
  ])('%s — тишина: исполнитель не вызван', async (_, handle) => {
    const { communities, studentSeen } = rig();

    await expect(communities.receive(signal(handle))).resolves.toBeUndefined();

    expect(studentSeen).toEqual([]);
  });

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
