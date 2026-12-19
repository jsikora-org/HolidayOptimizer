import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { formatShort } from '../core/dates';
import { PlannerStore } from '../core/planner.store';

@Component({
  selector: 'app-planner-panel',
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planner-panel.html',
  styleUrl: './planner-panel.scss',
})
export class PlannerPanel {
  protected readonly store = inject(PlannerStore);
  protected readonly fmt = formatShort;

  protected range(from: string, to: string): string {
    return from === to ? formatShort(from) : `${formatShort(from)} – ${formatShort(to)}`;
  }

  protected daysLabel(n: number): string {
    if (n === 1) return '1 dzień';
    return `${n} dni`;
  }
}
