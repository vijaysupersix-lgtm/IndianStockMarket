import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../services/auth.service';
import { StockService } from '../../services/stock.service';
import { Portfolio, WatchlistService, WatchlistStock } from '../../services/watchlist.service';

@Component({
  selector: 'app-stock',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink],
  templateUrl: './stock.component.html',
  styleUrl: './stock.component.scss'
})
export class StockComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly stockService = inject(StockService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly watchlist = inject(WatchlistService);
  private readonly route = inject(ActivatedRoute);

  userName = this.auth.userName;
  loading = false;
  error = '';
  stock: any = null;
  corporateActions: any = null;
  corporateActionsLoading = false;
  corporateActionsOpen = false;
  recentAnnouncements: unknown = null;
  recentAnnouncementsLoading = false;
  recentAnnouncementsError = '';
  recentAnnouncementsOpen = false;
  private recentAnnouncementsLoadedFor = '';
  stockDetailsOpen = true;
  watchlistPanelOpen = false;
  showPurchaseForm = false;
  editPurchaseAfterSearch = false;
  peerCompaniesOpen = false;
  shareholdingOpen = false;
  watchlistTableOpen = true;
  showNewPortfolioForm = false;
  newPortfolioName = '';
  portfolioNameMode: 'create' | 'rename' = 'create';
  portfolioError = '';
  purchasePortfolioId = '';

  stockForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]]
  });

  purchaseForm = this.fb.nonNullable.group({
    purchasePrice: ['', [Validators.required, Validators.min(0.01)]],
    purchaseDate: ['', Validators.required],
    quantity: ['', [Validators.required, Validators.min(1)]]
  });

  watchlistSortColumn: 'stock' | 'cmp' | 'buyPrice' | 'quantity' | 'buyDate' | 'gainLoss' | 'value' | 'days' = 'stock';
  watchlistSortDirection: 'asc' | 'desc' = 'asc';

  get sortedWatchlistStocks(): WatchlistStock[] {
    const stocks = [...this.watchlistStocks];
    const direction = this.watchlistSortDirection === 'asc' ? 1 : -1;

    return stocks.sort((left, right) => {
      const leftValue = this.watchlistSortValue(left, this.watchlistSortColumn);
      const rightValue = this.watchlistSortValue(right, this.watchlistSortColumn);

      if (leftValue === null && rightValue === null) return 0;
      if (leftValue === null) return 1;
      if (rightValue === null) return -1;

      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        return (leftValue - rightValue) * direction;
      }

      return String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: 'base' }) * direction;
    });
  }

  search(): void {
    if (this.stockForm.invalid) {
      this.stockForm.markAllAsTouched();
      return;
    }

    const name = this.stockForm.controls.name.value.trim();
    this.watchlistPanelOpen = false;
    this.loading = true;
    this.error = '';
    this.stock = null;
    this.corporateActions = null;
    this.recentAnnouncements = null;
    this.recentAnnouncementsError = '';
    this.recentAnnouncementsLoadedFor = '';
    this.corporateActionsOpen = false; // Reset corporate actions accordion
    this.stockDetailsOpen = true;
    this.peerCompaniesOpen = false;
    this.shareholdingOpen = false; // Reset shareholding pattern accordion

    this.stockService.getStock(name).pipe(finalize(() => this.loading = false)).subscribe({
      next: (response) => {
        this.stock = response;
        this.loadCorporateActions(name);
        if (this.editPurchaseAfterSearch) {
          this.editPurchaseAfterSearch = false;
          this.toggleWatchlist();
        }
      },
      error: (err) => {
        this.editPurchaseAfterSearch = false;
        this.error = err.status === 404
          ? 'Stock not found. Try a company name or NSE/BSE symbol.'
          : 'Unable to load stock details. Please try again.';
      }
    });
  }

  private loadCorporateActions(stockName: string): void {
    this.corporateActionsLoading = true;
    this.stockService.getCorporateActions(stockName).pipe(finalize(() => this.corporateActionsLoading = false)).subscribe({
      next: (response) => {
        this.corporateActions = response;
      },
      error: () => {
        this.corporateActions = null;
      }
    });
  }

  private loadRecentAnnouncements(stockName: string): void {
    this.recentAnnouncementsLoading = true;
    this.recentAnnouncementsError = '';
    this.recentAnnouncementsLoadedFor = stockName;
    this.stockService.getRecentAnnouncements(stockName).pipe(finalize(() => this.recentAnnouncementsLoading = false)).subscribe({
      next: (response) => this.recentAnnouncements = response,
      error: (err) => {
        this.recentAnnouncements = null;
        this.recentAnnouncementsLoadedFor = '';
        const status = Number(err?.status);
        const detail = typeof err?.error === 'string'
          ? err.error
          : err?.error?.detail ?? err?.error?.message ?? err?.error?.error;
        this.recentAnnouncementsError = detail
          ? `Recent announcements request failed${status ? ` (HTTP ${status})` : ''}: ${String(detail)}`
          : status
            ? `Recent announcements request failed (HTTP ${status}).`
            : 'Unable to reach the announcements API. Check the local proxy and API key.';
      }
    });
  }

  get recentAnnouncementItems(): Record<string, unknown>[] {
    return this.collectAnnouncementItems(this.recentAnnouncements).slice(0, 10);
  }

  private collectAnnouncementItems(value: unknown): Record<string, unknown>[] {
    if (Array.isArray(value)) {
      return value.map((item) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) return item as Record<string, unknown>;
        return { announcement: item };
      });
    }

    if (!value || typeof value !== 'object') return [];
    const record = value as Record<string, unknown>;
    const headers = record['header'];
    const rows = record['data'];
    if (Array.isArray(headers) && Array.isArray(rows)) {
      return rows.map((row) => Array.isArray(row)
        ? Object.fromEntries(headers.map((header, index) => [String(header), row[index]]))
        : (row && typeof row === 'object' ? row as Record<string, unknown> : { announcement: row })
      );
    }

    const nestedValues = Object.values(record).filter((item) => item !== null && typeof item === 'object');
    if (nestedValues.length) return nestedValues.flatMap((item) => this.collectAnnouncementItems(item));
    return Object.keys(record).length ? [record] : [];
  }

  announcementTitle(item: Record<string, unknown>, index: number): string {
    const title = this.announcementField(item, ['title', 'headline', 'subject', 'announcement', 'description']);
    return title === undefined || title === null || title === '' ? `Announcement ${index + 1}` : String(title);
  }

  announcementDate(item: Record<string, unknown>): string {
    const value = this.announcementField(item, [
      'date', 'announcement_date', 'announcementDate', 'submission_date', 'published_at',
      'publishedAt', 'broadcast_date', 'broadcastDate', 'created_at', 'createdAt', 'timestamp'
    ]);
    return value === undefined || value === null || value === '' ? 'Date unavailable' : String(value);
  }

  announcementLink(item: Record<string, unknown>): string {
    const value = this.announcementField(item, [
      'link', 'url', 'announcement_url', 'announcementUrl', 'attachment_url', 'attachmentUrl',
      'document_url', 'documentUrl', 'pdf_url', 'pdfUrl', 'details_url', 'detailsUrl'
    ]);
    return value === undefined || value === null ? '' : String(value);
  }

  private announcementField(item: Record<string, unknown>, names: string[]): unknown {
    const normalizedNames = new Set(names.map((name) => name.toLowerCase().replace(/[^a-z0-9]/g, '')));
    const match = Object.entries(item).find(([key]) => normalizedNames.has(key.toLowerCase().replace(/[^a-z0-9]/g, '')));
    return match?.[1];
  }

  toggleRecentAnnouncements(): void {
    this.recentAnnouncementsOpen = !this.recentAnnouncementsOpen;
    if (!this.recentAnnouncementsOpen || !this.stock) return;

    const stockName = this.stock?.companyName || this.details?.tickerId || this.stockForm.controls.name.value.trim();
    if (!this.recentAnnouncementsLoading && this.recentAnnouncementsLoadedFor !== stockName) {
      this.loadRecentAnnouncements(stockName);
    }
  }

  get details(): any {
    const reusable = this.stock?.stockDetailsReusableData;
    return reusable ? { ...this.stock, ...reusable } : (this.stock ?? {});
  }

  get companyName(): string {
    return this.stock?.companyName
      || this.details?.companyName
      || this.stockForm.controls.name.value
      || 'Company';
  }

  get tickerName(): string {
    return this.details?.tickerId
      || this.stock?.tickerId
      || 'Indian Listed Stock';
  }

  formatPrice(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `₹${number.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : String(value);
  }

  formatPercent(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `${number > 0 ? '+' : ''}${number.toFixed(2)}%` : String(value);
  }

  formatMarketCap(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number)
      ? `₹${number.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`
      : String(value);
  }

  formatLakhCrore(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    let number = Number(value);
    if (!Number.isFinite(number)) return String(value);

    if (number >= 1_000_000_000_000) number /= 10_000_000;
    else if (number >= 1_000_000_000) number /= 10_000_000;

    if (number >= 100_000) return `${(number / 100_000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}L Cr`;
    if (number >= 1_000) return `${number.toLocaleString('en-IN', { maximumFractionDigits: 1 })} Cr`;
    return `₹${number.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
  }

  get corporateSections(): any[] {
    if (!this.corporateActions || typeof this.corporateActions !== 'object') return [];

    return Object.entries(this.corporateActions)
      .filter(([, value]) => value && typeof value === 'object')
      .map(([key, value]: [string, any]) => ({
        key,
        title: value.title || this.formatCorporateTitle(key),
        header: Array.isArray(value.header) ? value.header : [],
        data: Array.isArray(value.data) ? value.data.slice(0, 6) : []
      }))
      .filter((section) => section.data.length);
  }

  formatCorporateTitle(key: string): string {
    return key.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  toggleCorporateActions(): void {
    this.corporateActionsOpen = !this.corporateActionsOpen;
  }

  toggleStockDetails(): void {
    this.stockDetailsOpen = !this.stockDetailsOpen;
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  get watchlistStocks(): WatchlistStock[] {
    return this.watchlist.stocks;
  }

  get portfolios(): Portfolio[] {
    return this.watchlist.portfolios;
  }

  get activePortfolioId(): string {
    return this.watchlist.activePortfolioId;
  }

  get activePortfolioName(): string {
    return this.watchlist.activePortfolio.name;
  }

  get purchasePortfolioName(): string {
    return this.portfolios.find((portfolio) => portfolio.id === this.purchasePortfolioId)?.name ?? this.activePortfolioName;
  }

  isStockInPurchasePortfolio(): boolean {
    return this.watchlist.containsInPortfolio(this.currentStockKey, this.purchasePortfolioId);
  }

  selectPortfolio(id: string): void {
    this.watchlist.selectPortfolio(id);
    this.portfolioError = '';
    this.showNewPortfolioForm = false;
    this.showPurchaseForm = false;
    this.watchlistTableOpen = true;
  }

  toggleNewPortfolioForm(): void {
    this.showNewPortfolioForm = !this.showNewPortfolioForm;
    this.portfolioNameMode = 'create';
    this.newPortfolioName = '';
    this.portfolioError = '';
  }

  renameActivePortfolio(): void {
    this.showNewPortfolioForm = true;
    this.portfolioNameMode = 'rename';
    this.newPortfolioName = this.activePortfolioName;
    this.portfolioError = '';
  }

  createPortfolio(): void {
    if (!this.newPortfolioName.trim()) {
      this.portfolioError = 'Enter a name for the new portfolio.';
      return;
    }

    if (this.portfolioNameMode === 'rename') {
      if (!this.watchlist.renamePortfolio(this.activePortfolioId, this.newPortfolioName)) {
        this.portfolioError = 'A portfolio with that name already exists.';
        return;
      }
    } else {
      const created = this.watchlist.createPortfolio(this.newPortfolioName);
      if (!created) {
        this.portfolioError = 'A portfolio with that name already exists.';
        return;
      }
    }

    this.newPortfolioName = '';
    this.portfolioError = '';
    this.showNewPortfolioForm = false;
    this.watchlistTableOpen = true;
    this.showPurchaseForm = false;
  }

  get currentStockKey(): string {
    return (this.details?.tickerId || this.stock?.tickerId || this.companyName).trim().toLowerCase();
  }

  isInWatchlist(): boolean {
    return this.watchlist.contains(this.currentStockKey);
  }

  toggleWatchlist(): void {
    if (!this.stock) return;
    this.purchasePortfolioId = this.activePortfolioId;
    const saved = this.watchlist.stocksForPortfolio(this.purchasePortfolioId)
      .find((item) => item.key === this.currentStockKey);
    this.purchaseForm.setValue({
      purchasePrice: saved?.purchasePrice ?? '',
      purchaseDate: saved?.purchaseDate ?? this.todayDate(),
      quantity: saved?.quantity ?? ''
    });
    this.showPurchaseForm = true;
  }

  selectPurchasePortfolio(portfolioId: string): void {
    this.purchasePortfolioId = portfolioId;
    const saved = this.watchlist.stocksForPortfolio(portfolioId)
      .find((item) => item.key === this.currentStockKey);
    this.purchaseForm.setValue({
      purchasePrice: saved?.purchasePrice ?? '',
      purchaseDate: saved?.purchaseDate ?? this.todayDate(),
      quantity: saved?.quantity ?? ''
    });
  }

  saveWatchlistPurchase(): void {
    if (this.purchaseForm.invalid || !this.stock) {
      this.purchaseForm.markAllAsTouched();
      return;
    }

    const purchase = this.purchaseForm.getRawValue();
    this.watchlist.add({
      key: this.currentStockKey,
      name: this.companyName,
      symbol: this.details?.tickerId || this.stock?.tickerId || this.companyName,
      searchTerm: this.stockForm.controls.name.value.trim(),
      price: String(this.details?.price ?? this.details?.close ?? ''),
      purchasePrice: purchase.purchasePrice,
      purchaseDate: purchase.purchaseDate,
      quantity: purchase.quantity,
      percentChange: String(this.details?.percentChange ?? this.stock?.percentChange ?? ''),
      weekHigh: String(this.details?.yhigh ?? this.stock?.yearHigh ?? ''),
      weekLow: String(this.details?.ylow ?? this.stock?.yearLow ?? ''),
      pe: String(this.details?.pPerEBasicExcludingExtraordinaryItemsTTM ?? this.metricValue('valuation', /pPerEBasicExcludingExtraordinaryItemsTTM|P\/E Basic excluding extraordinary items - TTM/i)),
      industryPe: String(this.details?.sectorPriceToEarningsValueRatio ?? this.metricValue('valuation', /sectorPriceToEarningsValueRatio|industry.*P\/E|sector.*P\/E/i)),
      bookValue: this.metricValue('persharedata', /^book value per share - most recent quarter/i),
      roe: this.metricValue('mgmtEffectiveness', /^return on average equity - trailing 12 month/i),
      metricsLoaded: true
    }, this.purchasePortfolioId || this.activePortfolioId);
    this.showPurchaseForm = false;
  }

  cancelWatchlistPurchase(): void {
    this.showPurchaseForm = false;
  }

  private todayDate(): string {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  profitLossAmount(stock: WatchlistStock): number | null {
    const currentPrice = Number(stock.price);
    const purchasePrice = Number(stock.purchasePrice);
    const quantity = Number(stock.quantity);
    if (!stock.purchasePrice || !stock.quantity || !Number.isFinite(currentPrice) || !Number.isFinite(purchasePrice) || !Number.isFinite(quantity) || purchasePrice <= 0 || quantity <= 0) return null;
    return (currentPrice - purchasePrice) * quantity;
  }

  profitLossPercent(stock: WatchlistStock): number | null {
    const amount = this.profitLossAmount(stock);
    const purchasePrice = Number(stock.purchasePrice);
    return amount === null ? null : (amount / (purchasePrice * Number(stock.quantity))) * 100;
  }

  currentMarketValue(stock: WatchlistStock): number | null {
    const price = Number(stock.price);
    const quantity = Number(stock.quantity);
    return stock.quantity && Number.isFinite(price) && Number.isFinite(quantity) && quantity > 0 ? price * quantity : null;
  }

  investedValue(stock: WatchlistStock): number | null {
    const purchasePrice = Number(stock.purchasePrice);
    const quantity = Number(stock.quantity);
    return stock.purchasePrice && stock.quantity && Number.isFinite(purchasePrice) && Number.isFinite(quantity) && purchasePrice > 0 && quantity > 0
      ? purchasePrice * quantity
      : null;
  }

  daysInvested(stock: WatchlistStock): number | null {
    if (!stock.purchaseDate) return null;
    const [year, month, day] = stock.purchaseDate.split('-').map(Number);
    if (!year || !month || !day) return null;
    const start = Date.UTC(year, month - 1, day);
    const today = new Date();
    const todayStart = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.max(0, Math.floor((todayStart - start) / 86_400_000));
  }

  formatProfitLoss(amount: number | null): string {
    if (amount === null) return '—';
    const prefix = amount > 0 ? '+' : amount < 0 ? '−' : '';
    return `${prefix}${this.formatPrice(Math.abs(amount))}`;
  }

  isGain(stock: WatchlistStock): boolean {
    const amount = this.profitLossAmount(stock);
    return amount !== null && amount > 0;
  }

  isLoss(stock: WatchlistStock): boolean {
    const amount = this.profitLossAmount(stock);
    return amount !== null && amount < 0;
  }

  currentPriceAboveBuy(stock: WatchlistStock): boolean {
    const currentPrice = Number(stock.price);
    const buyPrice = Number(stock.purchasePrice);
    return !!stock.purchasePrice && Number.isFinite(currentPrice) && Number.isFinite(buyPrice) && currentPrice > buyPrice;
  }

  currentPriceAtOrBelowBuy(stock: WatchlistStock): boolean {
    const currentPrice = Number(stock.price);
    const buyPrice = Number(stock.purchasePrice);
    return !!stock.purchasePrice && Number.isFinite(currentPrice) && Number.isFinite(buyPrice) && currentPrice <= buyPrice;
  }

  formatPurchaseDate(value?: string): string {
    if (!value) return '—';
    const [year, month, day] = value.split('-').map(Number);
    return year && month && day ? new Date(year, month - 1, day).toLocaleDateString('en-IN') : value;
  }

  private metricValue(section: string, match: RegExp): string {
    const metrics = this.stock?.keyMetrics?.[section];
    if (!Array.isArray(metrics)) return '';
    return String(metrics.find((metric: any) => match.test(`${metric.displayName ?? ''} ${metric.key ?? ''}`))?.value ?? '');
  }

  removeFromWatchlist(key: string): void {
    this.watchlist.remove(key);
  }

  openWatchlistStock(stock: WatchlistStock): void {
    this.watchlistPanelOpen = false;
    this.stockForm.controls.name.setValue(stock.searchTerm);
    this.search();
  }

  editWatchlistStock(stock: WatchlistStock): void {
    this.watchlistPanelOpen = false;
    this.editPurchaseAfterSearch = true;
    this.stockForm.controls.name.setValue(stock.searchTerm);
    this.search();
  }

  toggleWatchlistPanel(): void {
    this.watchlistPanelOpen = !this.watchlistPanelOpen;
    if (this.watchlistPanelOpen) {
      this.watchlistTableOpen = true;
      this.showPurchaseForm = false;
      this.refreshMissingWatchlistData();
      requestAnimationFrame(() => document.getElementById('watchlist')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  toggleWatchlistTable(): void {
    this.watchlistTableOpen = !this.watchlistTableOpen;
  }

  private refreshMissingWatchlistData(): void {
    const portfolioId = this.activePortfolioId;
    for (const saved of this.watchlist.stocksForPortfolio(portfolioId)) {
      this.stockService.getStock(saved.searchTerm).subscribe({
        next: (response: any) => {
          const details = response?.stockDetailsReusableData
            ? { ...response, ...response.stockDetailsReusableData }
            : (response ?? {});
          const metricValue = (section: string, match: RegExp): string => {
            const metrics = response?.keyMetrics?.[section];
            if (!Array.isArray(metrics)) return '';
            return String(metrics.find((metric: any) => match.test(`${metric.displayName ?? ''} ${metric.key ?? ''}`))?.value ?? '');
          };

          this.watchlist.update({
            ...saved,
            name: response?.companyName || saved.name,
            symbol: details.tickerId || saved.symbol,
            price: String(details.price ?? details.close ?? saved.price),
            percentChange: String(details.percentChange ?? response?.percentChange ?? saved.percentChange),
            weekHigh: String(details.yhigh ?? response?.yearHigh ?? saved.weekHigh ?? ''),
            weekLow: String(details.ylow ?? response?.yearLow ?? saved.weekLow ?? ''),
            pe: String(details.pPerEBasicExcludingExtraordinaryItemsTTM ?? metricValue('valuation', /pPerEBasicExcludingExtraordinaryItemsTTM|P\/E Basic excluding extraordinary items - TTM/i) ?? saved.pe ?? ''),
            industryPe: String(details.sectorPriceToEarningsValueRatio ?? metricValue('valuation', /sectorPriceToEarningsValueRatio|industry.*P\/E|sector.*P\/E/i) ?? saved.industryPe ?? ''),
            bookValue: metricValue('persharedata', /^book value per share - most recent quarter/i) || saved.bookValue || '',
            roe: metricValue('mgmtEffectiveness', /^return on average equity - trailing 12 month/i) || saved.roe || '',
            metricsLoaded: true
          }, portfolioId);
        },
        error: () => this.watchlist.update({ ...saved, metricsLoaded: true }, portfolioId)
      });
    }
  }

  sortWatchlist(column: 'stock' | 'cmp' | 'buyPrice' | 'quantity' | 'buyDate' | 'gainLoss' | 'value' | 'days'): void {
    if (this.watchlistSortColumn === column) {
      this.watchlistSortDirection = this.watchlistSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.watchlistSortColumn = column;
      this.watchlistSortDirection = 'asc';
    }
  }

  private watchlistSortValue(stock: WatchlistStock, column: 'stock' | 'cmp' | 'buyPrice' | 'quantity' | 'buyDate' | 'gainLoss' | 'value' | 'days'): number | string | null {
    switch (column) {
      case 'stock': return `${stock.name || ''} ${stock.symbol || ''}`.trim();
      case 'cmp': return this.toFiniteNumber(stock.price);
      case 'buyPrice': return this.toFiniteNumber(stock.purchasePrice);
      case 'quantity': return this.toFiniteNumber(stock.quantity);
      case 'buyDate': return stock.purchaseDate || null;
      case 'gainLoss': return this.profitLossAmount(stock);
      case 'value': return this.currentMarketValue(stock);
      case 'days': return this.daysInvested(stock);
    }
  }

  private toFiniteNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  get peerCompanies(): any[] {
    const list = this.findPeerCompanyList(this.stock);
    if (!Array.isArray(list)) return [];

    return list.filter((peer) => peer && typeof peer === 'object').map((peer: any) => {
      const name = peer.companyName || peer.name || peer.company || peer.peerCompanyName || 'Company';
      const symbol = peer.tickerId || peer.symbol || peer.ticker || peer.nseScriptCode || peer.bseId || name;
      const price = this.peerValue(peer, ['price', 'cmp', 'currentPrice', 'close']);
      const pe = this.peerValue(peer, ['priceToEarningsValueRatio', 'pPerEExcludingExtraordinaryItemsMostRecentFiscalYear', 'pe', 'PE', 'pE', 'pPerE', 'peRatio', 'priceToEarnings', 'pPerEBasicExcludingExtraordinaryItemsTTM']);
      const suppliedEps = this.peerValue(peer, ['eps', 'EPS', 'earningsPerShare', 'dilutedEPS', 'dilutedEps', 'basicEPS', 'basicEps', 'netIncomePerShare']);
      const peNumber = Number(pe);
      const priceNumber = Number(price);
      const eps = suppliedEps ?? (Number.isFinite(peNumber) && peNumber > 0 && Number.isFinite(priceNumber) ? priceNumber / peNumber : null);

      return {
        name,
        symbol,
        searchTerm: symbol || name,
        price,
        percentChange: this.peerValue(peer, ['percentChange', 'changePercent', 'pChange']),
        weekHigh: this.peerValue(peer, ['weekHigh', 'week52High', '52WeekHigh', 'yhigh', 'yearHigh']),
        weekLow: this.peerValue(peer, ['weekLow', 'week52Low', '52WeekLow', 'ylow', 'yearLow']),
        pe,
        eps,
        marketCap: this.peerValue(peer, ['marketCap', 'marketCapitalization', 'marketCapital', 'market_cap'])
      };
    });
  }

  private peerValue(source: any, keys: string[]): unknown {
    const normalizedKeys = keys.map((key) => key.toLowerCase().replace(/[^a-z0-9]/g, ''));

    const search = (value: unknown): unknown => {
      if (!value || typeof value !== 'object') return undefined;
      const record = value as Record<string, unknown>;

      for (const [key, child] of Object.entries(record)) {
        const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (normalizedKeys.includes(normalizedKey)
          && child !== undefined && child !== null && child !== '') return child;
      }

      for (const child of Object.values(record)) {
        if (child && typeof child === 'object') {
          const found = search(child);
          if (found !== undefined && found !== null && found !== '') return found;
        }
      }
      return undefined;
    };

    return search(source);
  }

  togglePeerCompanies(): void {
    this.peerCompaniesOpen = !this.peerCompaniesOpen;
  }

  openPeerCompany(peer: any): void {
    this.watchlistPanelOpen = false;
    this.stockForm.controls.name.setValue(String(peer.searchTerm || peer.name));
    this.search();
  }

  private findPeerCompanyList(value: unknown): unknown {
    if (!value || typeof value !== 'object') return undefined;
    const record = value as Record<string, unknown>;
    if (Array.isArray(record['peerCompanyList'])) return record['peerCompanyList'];

    for (const child of Object.values(record)) {
      if (child && typeof child === 'object') {
        const found = this.findPeerCompanyList(child);
        if (found) return found;
      }
    }
    return undefined;
  }

  get stockPeRatio(): unknown {
    const direct = this.findStockValue(this.stock, 'pPerEExcludingExtraordinaryItemsMostRecentFiscalYear');
    if (direct !== null && direct !== undefined && direct !== '') return direct;

    const keyMetrics = this.stock?.keyMetrics;
    if (keyMetrics && typeof keyMetrics === 'object') {
      for (const metrics of Object.values(keyMetrics)) {
        if (!Array.isArray(metrics)) continue;
        const match = metrics.find((metric: any) =>
          metric?.key === 'pPerEExcludingExtraordinaryItemsMostRecentFiscalYear'
          || /P\/E.*excluding extraordinary.*most recent fiscal year/i.test(`${metric?.displayName ?? ''} ${metric?.key ?? ''}`)
        );
        if (match?.value !== undefined && match?.value !== null && match?.value !== '') return match.value;
      }
    }

    return '—';
  }

  get stockEps(): unknown {
    for (const field of ['eps', 'EPS', 'earningsPerShare', 'dilutedEPS', 'dilutedEps', 'basicEPS', 'basicEps', 'netIncomePerShare']) {
      const direct = this.findStockValue(this.stock, field);
      if (direct !== null && direct !== undefined && direct !== '') return direct;
    }

    const keyMetrics = this.stock?.keyMetrics;
    if (keyMetrics && typeof keyMetrics === 'object') {
      for (const metrics of Object.values(keyMetrics)) {
        if (!Array.isArray(metrics)) continue;
        const match = metrics.find((metric: any) =>
          /eps|earnings per share|net income per share/i.test(`${metric?.displayName ?? ''} ${metric?.key ?? ''}`)
        );
        if (match?.value !== undefined && match?.value !== null && match?.value !== '') return match.value;
      }
    }

    return '—';
  }

  private findStockValue(value: unknown, fieldName: string): unknown {
    if (!value || typeof value !== 'object') return undefined;
    const record = value as Record<string, unknown>;

    if (record[fieldName] !== undefined && record[fieldName] !== null && record[fieldName] !== '') {
      return record[fieldName];
    }

    for (const child of Object.values(record)) {
      if (child && typeof child === 'object') {
        const found = this.findStockValue(child, fieldName);
        if (found !== undefined && found !== null && found !== '') return found;
      }
    }

    return undefined;
  }

  formatPeerMetric(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(2).replace(/\.00$/, '') : String(value);
  }

  get industryName(): string {
    const industry = this.findStockValue(this.stock, 'industry')
      || this.findStockValue(this.stock, 'mgIndustry')
      || this.findStockValue(this.stock, 'industryName')
      || this.findStockValue(this.stock, 'sector');
    return industry ? String(industry) : '—';
  }

  get stockBookValue(): unknown {
    const direct = this.findStockValue(this.stock, 'bookValuePerShareMostRecentQuarter');
    if (direct !== null && direct !== undefined && direct !== '') return direct;

    const metrics = this.stock?.keyMetrics?.persharedata;
    if (Array.isArray(metrics)) {
      const match = metrics.find((metric: any) =>
        metric?.key === 'bookValuePerShareMostRecentQuarter'
        || /book value per share.*most recent quarter/i.test(`${metric?.displayName ?? ''} ${metric?.key ?? ''}`)
      );
      if (match?.value !== undefined && match?.value !== null && match?.value !== '') return match.value;
    }

    return '—';
  }

  get shareholdingSections(): any[] {
    const list = this.findStockValue(this.stock, 'shareholding');
    if (!Array.isArray(list)) return [];

    const dateNames = new Set<string>();
    for (const section of list) {
      for (const item of Array.isArray(section?.categories) ? section.categories : []) {
        if (item?.holdingDate) dateNames.add(String(item.holdingDate));
      }
    }

    return [{
      title: 'Shareholding Pattern',
      dates: Array.from(dateNames).sort(),
      rows: list.map((section: any) => ({
        name: section.displayName || section.categoryName || 'Category',
        values: (Array.isArray(section.categories) ? section.categories : [])
          .reduce((result: Record<string, unknown>, item: any) => {
            result[item.holdingDate] = item.percentage;
            return result;
          }, {})
      }))
    }];
  }

  toggleShareholding(): void {
    this.shareholdingOpen = !this.shareholdingOpen;
  }

  formatShareholdingPercent(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `${number.toFixed(2).replace(/\.00$/, '')}%` : String(value);
  }

  get portfolioCurrentValue(): number {
    return this.watchlistStocks.reduce((total, stock) => total + (this.currentMarketValue(stock) ?? 0), 0);
  }

  get portfolioInvestedValue(): number {
    return this.watchlistStocks.reduce((total, stock) => total + (this.investedValue(stock) ?? 0), 0);
  }

  get portfolioGainLoss(): number {
    return this.watchlistStocks.reduce((total, stock) => total + (this.profitLossAmount(stock) ?? 0), 0);
  }

  ngOnInit(): void {
    const searchName = this.route.snapshot.queryParamMap.get('search');
    if (searchName) {
      this.stockForm.controls.name.setValue(searchName);
      this.search();
      return;
    }

    if (this.route.snapshot.queryParamMap.get('tab') === 'portfolio') {
      this.toggleWatchlistPanel();
    }
  }

  showStockWatch(): void {
    this.watchlistPanelOpen = false;
    this.showPurchaseForm = false;
  }

  openPortfolio(): void {
    this.watchlistPanelOpen = true;
    this.watchlistTableOpen = true;
    this.showPurchaseForm = false;
    this.refreshMissingWatchlistData();
    requestAnimationFrame(() => document.getElementById('watchlist')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
}
