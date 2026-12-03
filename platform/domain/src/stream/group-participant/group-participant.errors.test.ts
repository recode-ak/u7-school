import { describe, expect, it } from 'bun:test';
import { GroupParticipantErrors } from './group-participant.errors';
import { PARTICIPANT } from './group-participant.fixture';

// Тексты и виды ошибок заявок и исключения: их видит организатор на экранах
// решения (ux §2, §3, П-6), поэтому значение — дословно.
describe('GroupParticipantErrors', () => {
  it.each([
    ['REQUEST_NOT_PENDING', 'conflict', 'Заявка уже решена'],
    ['NOT_OUTSIDER', 'conflict', 'Участник уже не в списке'],
    [
      'HAS_BASIS',
      'conflict',
      'У участника появилось основание — исключать нечего',
    ],
  ] as const)('%s: вид %s, текст дословно', (name, kind, label) => {
    expect(GroupParticipantErrors[name]).toMatchObject({ kind, label });
  });

  it('NOT_FOUND: not_found, в payload — participantId', () => {
    const error = GroupParticipantErrors.NOT_FOUND.make({
      participantId: PARTICIPANT,
    });

    expect(error).toMatchObject({
      code: 'GROUP_PARTICIPANT_NOT_FOUND',
      kind: 'not_found',
      payload: { participantId: PARTICIPANT },
    });
  });
});
