import { Component, inject, OnInit } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { StockService } from '../../services/stock.service';

interface CommoditySection {
  title: string;
  items: Record<string, unknown>[];
}

@Component({
  selector: 'app-commodities',
  standalone: true,
  imports: [MatProgressSpinnerModule, RouterLink, RouterLinkActive],
  templateUrl: './commodities.component.html',
  styleUrl: './commodities.component.scss'
})
export class CommoditiesComponent implements OnInit {
  private readonly supportedProducts = new Set([
    'SILVERM', 'GOLDM', 'GOLD', 'GOLDGUINEA', 'GOLDPETAL', 'COPPER', 'CRUDEOIL'
  ]);
  private readonly importantFields = [
    { label: 'Product', keys: ['product'] },
    { label: 'Expiry', keys: ['expiry', 'expiry_date', 'expiryDate'] },
    { label: 'Last traded price', keys: ['last_traded_price', 'lastTradedPrice', 'ltp'] },
    { label: 'Price change %', keys: ['per_change', 'perChange', 'percent_change'] },
    { label: 'Open price', keys: ['open_price', 'openPrice', 'open'] },
    { label: 'High price', keys: ['high_price', 'highPrice', 'high'] },
    { label: 'Low price', keys: ['low_price', 'lowPrice', 'low'] },
    { label: 'Volume', keys: ['total_quantity_traded', 'totalQuantityTraded', 'volume'] },
    { label: 'Open interest', keys: ['open_interest', 'openInterest'] },
    { label: 'OI result', keys: ['oiResult', 'oi_result'] }
  ];

  private readonly stockService = inject(StockService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly userName = this.auth.userName ?? 'User';
  loading = true;
  error = '';
  sections: CommoditySection[] = [];

  ngOnInit(): void {
    this.stockService.getCommodities().pipe(finalize(() => this.loading = false)).subscribe({
      next: (response) => this.sections = this.normalizeResponse(response),
      error: () => this.error = 'Unable to load commodities. Please try again.'
    });
  }

  private normalizeResponse(response: unknown): CommoditySection[] {
    const sections: CommoditySection[] = [];
    const visit = (value: unknown, title: string, depth = 0): void => {
      if (depth > 6 || value === null || value === undefined) return;

      if (Array.isArray(value)) {
        const items = value.map((item) => this.toRecord(item));
        if (items.length) sections.push({ title: this.formatTitle(title), items });
        return;
      }

      if (typeof value !== 'object') return;
      const record = value as Record<string, unknown>;
      const nestedEntries = Object.entries(record).filter(([, child]) => child !== null && typeof child === 'object');
      if (!nestedEntries.length && Object.keys(record).length) {
        sections.push({ title: this.formatTitle(title), items: [record] });
        return;
      }

      for (const [key, child] of nestedEntries) {
        visit(child, key, depth + 1);
      }
    };

    visit(response, 'Commodities');
    return sections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => this.isRelevantCommodity(section.title, item))
      }))
      .filter((section) => section.items.length > 0);
  }

  private isRelevantCommodity(sectionTitle: string, item: Record<string, unknown>): boolean {
    const product = this.readField(item, ['product', 'product_name', 'productName', 'symbol']);
    const productCode = this.normalizeProduct(product ?? sectionTitle);
    const oiResult = this.readField(item, ['oiResult', 'oi_result']);
    return this.supportedProducts.has(productCode) && this.normalizeOiResult(oiResult) === 'longbuildup';
  }

  importantValues(item: Record<string, unknown>): Array<{ label: string; value: unknown }> {
    return this.importantFields.map((field) => ({
      label: field.label,
      value: this.readField(item, field.keys)
    }));
  }

  private readField(item: Record<string, unknown>, names: string[]): unknown {
    const normalizedNames = new Set(names.map((name) => this.normalizeFieldName(name)));
    const entry = Object.entries(item).find(([key]) => normalizedNames.has(this.normalizeFieldName(key)));
    return entry?.[1];
  }

  private normalizeProduct(value: unknown): string {
    return String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  private normalizeOiResult(value: unknown): string {
    return String(value ?? '').toLowerCase().replace(/[^a-z]/g, '');
  }

  private normalizeFieldName(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  private toRecord(value: unknown): Record<string, unknown> {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
    return { value };
  }

  formatTitle(value: string): string {
    return value.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  formatValue(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'number') return value.toLocaleString('en-IN');
    if (typeof value === 'object') return JSON.stringify(value) ?? String(value);
    return String(value);
  }

  itemTitle(item: Record<string, unknown>, index: number): string {
    const title = item['product'] ?? item['name'] ?? item['commodity'] ?? item['symbol'] ?? item['type'] ?? item['instrument'];
    return title === undefined || title === null || title === '' ? `Commodity ${index + 1}` : String(title);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
