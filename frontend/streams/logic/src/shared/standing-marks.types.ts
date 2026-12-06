import type { Standing } from '@u7-scl/domain/stream/contract';

/** Значок легенды и положение, которое он обозначает. */
export type LegendItem = {
  readonly mark: string;
  readonly standing: Standing;
};
