import type { Standing } from '@o-scl/domain/stream/contract';

/** Значок легенды и положение, которое он обозначает. */
export type LegendItem = {
  readonly mark: string;
  readonly standing: Standing;
};
