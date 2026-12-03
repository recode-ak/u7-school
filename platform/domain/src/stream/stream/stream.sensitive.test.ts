import { describe, expect, test } from 'bun:test';
import { SensitiveMask } from 'dmg-core';
import { EnrollStudentUcDef } from '../student/uc/enroll-student.uc';
import { StreamState } from './stream.state';
import { CreateStreamUcDef } from './uc/create-stream.uc';
import { EditStreamUcDef } from './uc/edit-stream.uc';
import { GetStreamEnrollmentKeyUcDef } from './uc/get-stream-enrollment-key.uc';

const mask = new SensitiveMask();

describe('stream: места с персональными данными помечены F.sensitive', () => {
  test.each([
    {
      place: 'state: enrollmentKey',
      schema: StreamState,
      path: 'enrollmentKey',
    },
    {
      place: 'state: telegramGroupInvite',
      schema: StreamState,
      path: 'telegramGroupInvite',
    },
    {
      place: 'state: topic (в handle — id группы)',
      schema: StreamState,
      path: 'topic',
    },
    {
      place: 'enrollStudent: вход enrollmentKey',
      schema: EnrollStudentUcDef.input,
      path: 'enrollmentKey',
    },
    {
      place: 'createStream: вход enrollmentKey',
      schema: CreateStreamUcDef.input,
      path: 'enrollmentKey',
    },
    {
      place: 'editStream: вход enrollmentKey',
      schema: EditStreamUcDef.input,
      path: 'enrollmentKey',
    },
    {
      place: 'getStreamEnrollmentKey: выход enrollmentKey',
      schema: GetStreamEnrollmentKeyUcDef.output,
      path: 'enrollmentKey',
    },
  ])('$place', ({ schema, path }) => {
    expect(mask.isSensitive(schema, path)).toBe(true);
  });
});
