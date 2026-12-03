export * from './infra';
// DMG: модуль stream
export * from './stream.module';
export { StreamTopicsFake } from './topics/stream-topics.fake';
export { StreamTopicsSlot } from './topics/stream-topics.slot';
export type {
  StreamTopicsPort,
  TopicFailure,
  TopicOutcome,
} from './topics/stream-topics.types';
