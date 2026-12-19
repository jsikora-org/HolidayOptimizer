import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PlannerStore } from './core/planner.store';
import { ThemeService } from './core/theme.service';
import { Footer } from './footer/footer';
import { Month } from './month/month';
import { PlannerPanel } from './planner-panel/planner-panel';

@Component({
  selector: 'app-root',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTooltipModule,
    Month,
    PlannerPanel,
    Footer,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly store = inject(PlannerStore);
  protected readonly theme = inject(ThemeService);

  protected onAllowance(event: Event): void {
    this.store.setAllowance(Number((event.target as HTMLInputElement).value));
  }

  protected onCarry(event: Event): void {
    this.store.setCarry(Number((event.target as HTMLInputElement).value));
  }
}
