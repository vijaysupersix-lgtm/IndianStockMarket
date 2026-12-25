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

export interface Portfolio {
  id: string;
  name: string;
  stocks: WatchlistStock[];
}

@Injectable({ providedIn: 'root' })
export class WatchlistService {
  private readonly portfoliosStorageKey = 'ism-portfolios';
  private readonly activePortfolioStorageKey = 'ism-active-portfolio';
  private readonly legacyWatchlistStorageKey = 'ism-watchlist';

  get portfolios(): Portfolio[] {
    try {
      const saved = localStorage.getItem(this.portfoliosStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as Portfolio[];
        }
      }

      const legacyStocks = this.readLegacyStocks();
      const initialPortfolio: Portfolio = {
        id: 'portfolio-default',
        name: 'My Portfolio',
        stocks: legacyStocks
      };
      this.savePortfolios([initialPortfolio]);
      this.selectPortfolio(initialPortfolio.id);
      return [initialPortfolio];
    } catch {
      return [{ id: 'portfolio-default', name: 'My Portfolio', stocks: [] }];
    }
  }

  get activePortfolioId(): string {
    const portfolios = this.portfolios;
    const savedId = localStorage.getItem(this.activePortfolioStorageKey);
    const active = portfolios.find((portfolio) => portfolio.id === savedId) ?? portfolios[0];
    if (active && active.id !== savedId) {
      localStorage.setItem(this.activePortfolioStorageKey, active.id);
    }
    return active?.id ?? 'portfolio-default';
  }

  get stocks(): WatchlistStock[] {
    return this.activePortfolio.stocks;
  }

  get activePortfolio(): Portfolio {
    const portfolios = this.portfolios;
    return portfolios.find((portfolio) => portfolio.id === this.activePortfolioId) ?? portfolios[0];
  }

  contains(key: string): boolean {
    return this.containsInPortfolio(key, this.activePortfolioId);
  }

  stocksForPortfolio(id: string): WatchlistStock[] {
    return this.portfolios.find((portfolio) => portfolio.id === id)?.stocks ?? [];
  }

  containsInPortfolio(key: string, id: string): boolean {
    return this.stocksForPortfolio(id).some((stock) => stock.key === key);
  }

  selectPortfolio(id: string): void {
    if (this.portfolios.some((portfolio) => portfolio.id === id)) {
      localStorage.setItem(this.activePortfolioStorageKey, id);
    }
  }

  createPortfolio(name: string): Portfolio | null {
    const normalizedName = name.trim();
    if (!normalizedName || this.portfolios.some((portfolio) => portfolio.name.toLowerCase() === normalizedName.toLowerCase())) {
      return null;
    }

    const portfolio: Portfolio = {
      id: `portfolio-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name: normalizedName,
      stocks: []
    };
    this.savePortfolios([...this.portfolios, portfolio]);
    this.selectPortfolio(portfolio.id);
    return portfolio;
  }

  renamePortfolio(id: string, name: string): boolean {
    const normalizedName = name.trim();
    const portfolios = this.portfolios;
    if (!normalizedName || portfolios.some((portfolio) =>
      portfolio.id !== id && portfolio.name.toLowerCase() === normalizedName.toLowerCase()
    )) {
      return false;
    }

    let renamed = false;
    this.savePortfolios(portfolios.map((portfolio) => {
      if (portfolio.id !== id) return portfolio;
      renamed = true;
      return { ...portfolio, name: normalizedName };
    }));
    return renamed;
  }

  add(stock: WatchlistStock, portfolioId = this.activePortfolioId): void {
    const stocks = this.stocksForPortfolio(portfolioId).filter((item) => item.key !== stock.key);
    this.updatePortfolio(portfolioId, [stock, ...stocks]);
  }

  remove(key: string, portfolioId = this.activePortfolioId): void {
    this.updatePortfolio(portfolioId, this.stocksForPortfolio(portfolioId).filter((stock) => stock.key !== key));
  }

  update(stock: WatchlistStock, portfolioId = this.activePortfolioId): void {
    this.updatePortfolio(portfolioId, this.stocksForPortfolio(portfolioId).map((item) =>
      item.key === stock.key ? { ...item, ...stock } : item
    ));
  }

  private updatePortfolio(id: string, stocks: WatchlistStock[]): void {
    this.savePortfolios(this.portfolios.map((portfolio) =>
      portfolio.id === id ? { ...portfolio, stocks } : portfolio
    ));
  }

  private readLegacyStocks(): WatchlistStock[] {
    try {
      const saved = localStorage.getItem(this.legacyWatchlistStorageKey);
      const parsed = saved ? JSON.parse(saved) as unknown : [];
      return Array.isArray(parsed) ? parsed as WatchlistStock[] : [];
    } catch {
      return [];
    }
  }

  private savePortfolios(portfolios: Portfolio[]): void {
    localStorage.setItem(this.portfoliosStorageKey, JSON.stringify(portfolios));
  }
}
