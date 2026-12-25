import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class StockService {
  private readonly http = inject(HttpClient);

  getStock(name: string): Observable<unknown> {
    return this.http.get('/api/stock', {
      params: { name }
    });
  }

  getTrendingStocks(): Observable<unknown> {
    return this.http.get('/api/trending');
  }

  getCorporateActions(stockName: string): Observable<unknown> {
    return this.http.get('/api/corporate-actions', {
      params: { stock_name: stockName }
    });
  }

  getRecentAnnouncements(stockName: string): Observable<unknown> {
    return this.http.get('/api/recent-announcements', {
      params: { stock_name: stockName }
    });
  }

  getIpoList(): Observable<unknown> {
    return this.http.get('/api/ipo');
  }

  getCommodities(): Observable<unknown> {
    return this.http.get('/api/commodities');
  }

  getJobs(): Observable<unknown> {
    return this.http.get('/api/jobs', { params: { limit: '20' } });
  }
}
