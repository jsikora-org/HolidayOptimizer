import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CalendarMonth } from '../core/calendar';
import { IsoDate, MONTH_NAMES, WEEKDAY_SHORT } from '../core/dates';

@Component({
  selector: 'app-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="month">
      <h3 class="month__title">{{ monthNames[month().index] }}</h3>
      <div class="month__grid" role="grid">
        @for (label of weekdays; track label; let i = $index) {
          <span class="month__weekday" [class.month__weekday--weekend]="i >= 5">{{ label }}</span>
        }
        @for (pad of padding(); track $index) {
          <span class="day day--pad" aria-hidden="true"></span>
        }
        @for (day of month().days; track day.iso) {
          <button
            type="button"
            class="day"
            [class.day--weekend]="day.kind === 'weekend'"
            [class.day--holiday]="day.kind === 'holiday'"
            [class.day--selected]="selected().has(day.iso)"
            [class.day--suggested]="suggested().has(day.iso) && !selected().has(day.iso)"
            [class.day--today]="day.iso === today()"
            [class.day--past]="day.iso < today()"
            [disabled]="day.kind !== 'work'"
            [attr.title]="day.holidayName ?? null"
            [attr.aria-pressed]="day.kind === 'work' ? selected().has(day.iso) : null"
            (click)="toggle.emit(day.iso)"
          >
            {{ day.day }}
          </button>
        }
      </div>
    </section>
  `,
  styleUrl: './month.scss',
})
export class Month {
  readonly month = input.required<CalendarMonth>();
  readonly selected = input.required<ReadonlySet<IsoDate>>();
  readonly suggested = input.required<ReadonlySet<IsoDate>>();
  readonly today = input.required<IsoDate>();
  readonly toggle = output<IsoDate>();

  protected readonly monthNames = MONTH_NAMES;
  protected readonly weekdays = WEEKDAY_SHORT;

  protected padding(): unknown[] {
    return Array.from({ length: this.month().offset });
  }
}
