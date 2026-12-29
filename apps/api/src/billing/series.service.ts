import { Inject, Injectable } from '@nestjs/common';
import { financialYearOf, formatSeriesNumber, hospitalDate } from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { SERIES_REPOSITORY } from './receipt.repository';
import type { SeriesRepository } from './receipt.repository';

const SERIES = { bill: 'OP', receipt: 'AR' } as const;

@Injectable()
export class SeriesService {
  constructor(
    @Inject(SERIES_REPOSITORY) private readonly counters: SeriesRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async nextNumber(kind: keyof typeof SERIES): Promise<string> {
    const year = financialYearOf(hospitalDate(this.clock.now()));
    const series = SERIES[kind];
    return formatSeriesNumber(series, year, await this.counters.next(series, year));
  }
}
