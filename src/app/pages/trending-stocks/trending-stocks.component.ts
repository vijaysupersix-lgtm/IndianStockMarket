import { Component, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { StockService } from '../../services/stock.service';
import { AuthService } from '../../services/auth.service';

interface TrendingSection {
  title: string;
  items: any[];
}

@Component({
  selector: 'app-trending-stocks',
  standalone: true,
  imports: [MatCardModule, MatProgressSpinnerModule, RouterLink, RouterLinkActive],
  templateUrl: './trending-stocks.component.html',
  styleUrl: './trending-stocks.component.scss'
})
export class TrendingStocksComponent implements OnInit {
  private readonly stockService = inject(StockService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  loading = true;
  error = '';
  sections: TrendingSection[] = [];
  openSections: Record<string, boolean> = {};
  openItems: Record<string, boolean> = {};

  readonly userName = this.auth.userName ?? 'User';

  ngOnInit(): void {
    this.stockService.getTrendingStocks().pipe(finalize(() => this.loading = false)).subscribe({
      next: (response) => this.sections = this.normalizeResponse(response),
      error: () => {
        this.error = 'Unable to load trending stocks. Please try again.';
      }
    });
  }

  private normalizeResponse(response: unknown): TrendingSection[] {
    if (Array.isArray(response)) {
      return [{ title: 'Trending Stocks', items: response }];
    }

    if (response && typeof response === 'object') {
      const object = response as Record<string, unknown>;
      const sections: TrendingSection[] = [];

      const collectArrays = (value: unknown, title = 'Trending Stocks'): void => {
        if (Array.isArray(value)) {
          sections.push({ title: this.formatTitle(title), items: value as any[] });
          return;
        }

        if (value && typeof value === 'object') {
          for (const [key, nestedValue] of Object.entries(value as Record<string, unknown>)) {
            collectArrays(nestedValue, key);
          }
        }
      };

      collectArrays(object);
      if (sections.length) return sections;
      return [{ title: 'Trending Stocks', items: [object] }];
    }

    return [];
  }

  private formatTitle(title: string): string {
    return title
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  name(item: any): string {
    return item?.company_name || item?.companyName || item?.name || item?.ticker || item?.ticker_id || item?.tickerId || item?.symbol || 'Stock';
  }

  searchTerm(item: any): string {
    return item?.companyName || item?.company_name || item?.name || item?.tickerId || item?.ticker_id || item?.symbol || item?.ticker || '';
  }

  itemKey(item: any, sectionTitle: string, index: number): string {
    return `${sectionTitle}:${this.searchTerm(item) || index}`;
  }

  toggleItem(key: string): void {
    this.openItems[key] = !this.openItems[key];
  }

  symbol(item: any): string {
    return item?.ric || item?.ticker_id || item?.tickerId || item?.symbol || item?.ticker || '—';
  }

  price(item: any): string {
    const value = item?.price ?? item?.close ?? item?.ltp ?? item?.current_value;
    return this.formatRupees(value);
  }

  volume(item: any): string {
    const value = item?.volume ?? item?.volume_traded ?? item?.traded_volume;
    if (value === undefined || value === null || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString('en-IN') : String(value);
  }

  marketCap(item: any): string {
    const direct = item?.market_cap ?? item?.marketCap ?? item?.market_capitalization;
    if (direct !== undefined && direct !== null && direct !== '') {
      return this.formatRupees(direct, ' Cr');
    }

    const price = Number(item?.price ?? item?.close);
    const sharesCrore = Number(item?.total_share_outstanding);
    if (Number.isFinite(price) && Number.isFinite(sharesCrore)) {
      const crore = price * sharesCrore;
      return `₹${crore.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
    }
    return '—';
  }

  change(item: any): string {
    const value = item?.percent_change ?? item?.percentChange ?? item?.change_percentage ?? item?.change;
    if (value === undefined || value === null || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `${number > 0 ? '+' : ''}${number.toFixed(2)}%` : String(value);
  }

  isNegative(item: any): boolean {
    const value = item?.percent_change ?? item?.percentChange ?? item?.change_percentage ?? item?.change;
    return value !== undefined && value !== null && Number(value) < 0;
  }

  private formatRupees(value: unknown, suffix = ''): string {
    if (value === undefined || value === null || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number)
      ? `₹${number.toLocaleString('en-IN', { maximumFractionDigits: 2 })}${suffix}`
      : String(value);
  }

  metricPrice(item: any, fields: string[]): string {
    const value = fields.map((field) => item?.[field]).find((candidate) => candidate !== undefined && candidate !== null && candidate !== '');
    return this.formatRupees(value);
  }

  rating(item: any): string {
    const value = item?.overallRating ?? item?.overall_rating ?? item?.rating ?? item?.recommendation;
    return value === undefined || value === null || value === '' ? '—' : String(value);
  }

  toggleSection(title: string): void {
    this.openSections[title] = !this.openSections[title];
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
