import { describe, expect, it } from 'bun:test';
import { allowed } from 'dmg-core';
import { MessageAr } from './message.ar';
import { stored, U } from './message.fixture';
import { MessagePolicy } from './message.policy';

const ctx = { message: MessageAr.restore(stored()) };
const user = (uuid: string) => ({ uuid });
const { isParticipant } = MessagePolicy.rules;

describe('MessagePolicy.isParticipant', () => {
  it('отправитель — allowed', () => {
    expect(isParticipant.evaluate(user(U.alice), ctx)).toEqual(allowed);
  });

  it('адресат — allowed', () => {
    expect(isParticipant.evaluate(user(U.bob), ctx)).toEqual(allowed);
  });

  it('посторонний — denied', () => {
    const decision = isParticipant.evaluate(user(U.carol), ctx);
    expect(decision.allowed).toBe(false);
    expect(decision).toMatchObject({ rule: 'isParticipant' });
  });
});
