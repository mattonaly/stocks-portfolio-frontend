import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { StockApiItem, StockApiResponse, StockPriceUpdate, WsMessage } from '../models/stock.model';
import { environment } from '../../environments/environment';

const GROSS_MULTIPLIER = 1.23;

@Injectable({ providedIn: 'root' })
export class StockService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly _stocks = signal<StockApiItem[]>([]);
  readonly stocks = this._stocks.asReadonly();

  private readonly _recentlyUpdatedIds = signal<Set<number>>(new Set());
  readonly recentlyUpdatedIds = this._recentlyUpdatedIds.asReadonly();

  private ws: WebSocket | null = null;
  private clearHighlightTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.loadData();
    this.connectWebSocket();
  }

  loadData(): void {
    this.http.get<StockApiResponse>(`${environment.apiBase}/get_data`).subscribe({
      next: (res) => this._stocks.set(res.data),
      error: (err) => console.error('Failed to load stock data', err),
    });
  }

  saveData(name: string, shares: number): Observable<unknown> {
    return this.http.post(`${environment.apiBase}/save_data`, { name, shares });
  }

  private connectWebSocket(): void {
    this.ws = new WebSocket(environment.wsUrl);
    this.ws.onmessage = (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data as string) as WsMessage;
        if (message.type !== 'price_update') return;
        const updatedIds = new Set(message.data.map((u) => u.id));
        this._stocks.update((current) =>
          current.map((stock) => {
            const update = message.data.find((u: StockPriceUpdate) => u.id === stock.id);
            return update
              ? {
                  ...stock,
                  name: update.name,
                  shares: update.shares,
                  price_net: update.price_net,
                  price_gross: update.price_net * GROSS_MULTIPLIER,
                }
              : stock;
          }),
        );
        this._recentlyUpdatedIds.set(updatedIds);
        if (this.clearHighlightTimer) clearTimeout(this.clearHighlightTimer);
        this.clearHighlightTimer = setTimeout(() => this._recentlyUpdatedIds.set(new Set()), 3000);
      } catch {
        console.error('Failed to parse WebSocket message', event.data);
      }
    };
    this.ws.onerror = () => console.error('WebSocket connection error');
  }

  ngOnDestroy(): void {
    if (this.clearHighlightTimer) clearTimeout(this.clearHighlightTimer);
    this.ws?.close();
  }
}
