import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  afterRenderEffect,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Chart, ArcElement, PieController, Tooltip, Legend } from 'chart.js';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { StockService } from '../services/stock.service';
import { StockApiItem, StockRow } from '../models/stock.model';
import { AddStockDialogComponent, AddStockDialogResult } from './add-stock-dialog/add-stock-dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

Chart.register(ArcElement, PieController, Tooltip, Legend);

const CHART_COLORS = [
  '#FF6384',
  '#36A2EB',
  '#FFCE56',
  '#4BC0C0',
  '#9966FF',
  '#FF9F40',
  '#C9CBCF',
  '#E7E9ED',
];

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, MatTableModule, MatButtonModule, MatDialogModule, CurrencyPipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class HomeComponent implements OnDestroy {
  private readonly dialog = inject(MatDialog);
  private readonly stockService = inject(StockService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly displayedColumns = ['name', 'shares', 'grossValue', 'netValue'];
  protected readonly recentlyUpdatedIds = this.stockService.recentlyUpdatedIds;

  protected readonly stocks = computed<StockRow[]>(() =>
    this.stockService.stocks().map((s: StockApiItem) => ({
      id: s.id,
      name: s.name,
      shares: s.shares,
      grossValue: s.price_gross,
      netValue: s.price_net,
    })),
  );

  private readonly chartCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('chartCanvas');
  private chart: Chart | null = null;

  constructor() {
    afterRenderEffect(() => {
      const stocks = this.stocks();
      const canvas = this.chartCanvas().nativeElement;

      if (!this.chart) {
        this.chart = new Chart(canvas, {
          type: 'pie',
          data: {
            labels: stocks.map((s) => s.name),
            datasets: [
              {
                data: stocks.map((s) => s.shares),
                backgroundColor: CHART_COLORS,
              },
            ],
          },
          options: {
            responsive: true,
            plugins: {
              legend: { position: 'bottom' },
              tooltip: { enabled: true },
            },
          },
        });
      } else {
        this.chart.data.labels = stocks.map((s) => s.name);
        this.chart.data.datasets[0].data = stocks.map((s) => s.shares);
        this.chart.update();
      }
    });
  }

  openAddDialog(): void {
    this.dialog
      .open<AddStockDialogComponent, void, AddStockDialogResult>(AddStockDialogComponent)
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result) {
          this.stockService.saveData(result.name, result.shares).subscribe({
            next: () => this.stockService.loadData(),
            error: (err) => console.error('Failed to save stock data', err),
          });
        }
      });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}
