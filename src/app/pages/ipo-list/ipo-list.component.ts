import { Component, inject, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { StockService } from '../../services/stock.service';
import { AuthService } from '../../services/auth.service';

interface IpoSection {
  key: string;
  title: string;
  items: any[];
}

@Component({
  selector: 'app-ipo-list',
  standalone: true,
  imports: [MatCardModule, MatProgressSpinnerModule, RouterLink, RouterLinkActive],
  templateUrl: './ipo-list.component.html',
  styleUrl: './ipo-list.component.scss'
})
export class IpoListComponent implements OnInit {
  private readonly stockService = inject(StockService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  loading = true;
  error = '';
  sections: IpoSection[] = [];
  openSections: Record<string, boolean> = {};

  readonly userName = this.auth.userName ?? 'User';

  ngOnInit(): void {
    this.stockService.getIpoList().pipe(finalize(() => this.loading = false)).subscribe({
      next: (response) => this.sections = this.normalizeResponse(response),
      error: () => this.error = 'Unable to load IPO list. Please try again.'
    });
  }

  private normalizeResponse(response: unknown): IpoSection[] {
    if (!response || typeof response !== 'object') return [];

    const record = response as Record<string, unknown>;
    const titles: Record<string, string> = {
      active: 'Active IPOs',
      upcoming: 'Upcoming IPOs',
      pre_apply: 'Pre-Apply IPOs',
      closed: 'Closed IPOs',
      listed: 'Listed IPOs'
    };

    return Object.entries(record)
      .filter(([, value]) => Array.isArray(value))
      .map(([key, value]) => ({
        key,
        title: titles[key] || this.formatTitle(key),
        items: value as any[]
      }))
      .filter((section) => section.items.length);
  }

  private formatTitle(title: string): string {
    return title.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) + ' IPOs';
  }

  formatPrice(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number)
      ? `₹${number.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      : String(value);
  }

  formatDate(value: unknown): string {
    if (!value) return '—';
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  priceRange(item: any): string {
    if (item?.min_price === null && item?.max_price === null) return '—';
    if (item?.min_price && item?.max_price) return `${this.formatPrice(item.min_price)} – ${this.formatPrice(item.max_price)}`;
    return this.formatPrice(item?.issue_price ?? item?.min_price ?? item?.max_price);
  }

  listingGains(item: any): string {
    const value = item?.listing_gains;
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `${number > 0 ? '+' : ''}${number.toFixed(2)}%` : String(value);
  }

  isPositive(item: any): boolean {
    const value = Number(item?.listing_gains);
    return Number.isFinite(value) && value >= 0;
  }

  toggleSection(key: string): void {
    this.openSections[key] = !this.openSections[key];
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
