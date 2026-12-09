import { describe, expect, test } from 'bun:test';
import { SensitiveMask, toJsonSchema } from 'dmg-core';
import { EnrollStudentUcDef } from '../student/uc/enroll-student.uc';
import { StreamState } from './stream.state';
import { CreateStreamUcDef } from './uc/create-stream.uc';
import { EditStreamUcDef } from './uc/edit-stream.uc';
import { GetStreamEnrollmentKeyUcDef } from './uc/get-stream-enrollment-key.uc';
import { ListStreamTopicPlacesUcDef } from './uc/list-stream-topic-places.uc';

// Принцип открытых данных (D-124 dmg-core): скрыто в логе только кодовое
// слово (`enrollmentKey`); `topic.handle` (id группы) открыт.
const mask = new SensitiveMask();

describe('stream: метка F.sensitive — только у кодового слова', () => {
  test.each([
    {
      place: 'state: enrollmentKey',
      schema: StreamState,
      path: 'enrollmentKey',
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
  ])('помечено: $place', ({ schema, path }) => {
    expect(mask.isSensitive(schema, path)).toBe(true);
  });

  test.each([
    { place: 'state: topic', schema: StreamState, path: 'topic' },
    {
      place: 'listStreamTopicPlaces: выход topic',
      schema: ListStreamTopicPlacesUcDef.output,
      path: 'topic',
    },
  ])('не помечено: $place', ({ schema, path }) => {
    expect(mask.isSensitive(schema, path)).toBe(false);
  });
});

describe('stream: служебные поля F.service', () => {
  type Node = { service?: boolean; properties?: Record<string, Node> };
  const props = (toJsonSchema(StreamState) as Node).properties ?? {};

  test.each([
    {
      place: 'topic.announcedAt (отсев повторного напоминания)',
      node: props.topic?.properties?.announcedAt,
    },
    {
      place: 'enrollmentKeyChangedAt (граница отсчёта неудач записи)',
      node: props.enrollmentKeyChangedAt,
    },
  ])('служебное: $place', ({ node }) => {
    expect(node?.service).toBe(true);
  });

  test.each([
    { place: 'topic.removeAt', node: props.topic?.properties?.removeAt },
    { place: 'topicRemovedAt', node: props.topicRemovedAt },
  ])('не служебное: $place', ({ node }) => {
    expect(node).toBeDefined();
    expect(node?.service).toBeUndefined();
  });
});
