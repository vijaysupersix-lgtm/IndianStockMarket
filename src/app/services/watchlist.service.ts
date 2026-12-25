import { Injectable } from '@angular/core';

export interface WatchlistStock {
  key: string;
  name: string;
  symbol: string;
  searchTerm: string;
  price: string;
  percentChange: string;
  purchasePrice?: string;
  purchaseDate?: string;
  quantity?: string;
  weekHigh?: string;
  weekLow?: string;
  pe?: string;
  industryPe?: string;
  bookValue?: string;
  roe?: string;
  metricsLoaded?: boolean;
}

@Injectable({ providedIn: 'root' })
export class WatchlistService {
  private readonly storageKey = 'ism-watchlist';

  get stocks(): WatchlistStock[] {
    try {
      const saved = localStorage.getItem(this.storageKey);
      return saved ? JSON.parse(saved) as WatchlistStock[] : [];
    } catch {
      return [];
    }
  }

  contains(key: string): boolean {
    return this.stocks.some((stock) => stock.key === key);
  }

  add(stock: WatchlistStock): void {
    const stocks = this.stocks.filter((item) => item.key !== stock.key);
    this.save([stock, ...stocks]);
  }

  remove(key: string): void {
    this.save(this.stocks.filter((stock) => stock.key !== key));
  }

  update(stock: WatchlistStock): void {
    this.save(this.stocks.map((item) => item.key === stock.key ? { ...item, ...stock } : item));
  }

  private save(stocks: WatchlistStock[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(stocks));
  }
}
