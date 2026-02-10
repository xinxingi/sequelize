import type { GaussDbDialect } from './dialect.js';
import { GaussDbQueryInterfaceTypescript } from './query-interface-typescript.internal.js';

export class GaussDbQueryInterface<
  Dialect extends GaussDbDialect = GaussDbDialect,
> extends GaussDbQueryInterfaceTypescript<Dialect> {}
