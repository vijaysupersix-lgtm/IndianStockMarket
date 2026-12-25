import { Component, inject, OnInit } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { StockService } from '../../services/stock.service';

type JobRecord = Record<string, unknown>;

@Component({
  selector: 'app-jobs',
  standalone: true,
  imports: [MatProgressSpinnerModule, RouterLink, RouterLinkActive],
  templateUrl: './jobs.component.html',
  styleUrl: './jobs.component.scss'
})
export class JobsComponent implements OnInit {
  private readonly stockService = inject(StockService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly userName = this.auth.userName ?? 'User';
  loading = true;
  error = '';
  jobs: JobRecord[] = [];
  expandedJobs = new Set<number>();

  ngOnInit(): void {
    this.stockService.getJobs().pipe(finalize(() => this.loading = false)).subscribe({
      next: (response) => this.jobs = this.normalizeJobs(response),
      error: (err) => {
        const detail = typeof err?.error === 'string'
          ? err.error
          : err?.error?.detail ?? err?.error?.message ?? err?.error?.error;
        const detailText = detail ? String(detail) : '';
        if (err?.status === 401 || /missing api key|invalid api key/i.test(detailText)) {
          this.error = 'The Jobs API rejected or did not receive its key. Set JOBS_API_KEY in Vercel, then redeploy.';
        } else if (detailText) {
          this.error = `Unable to load jobs: ${detailText}`;
        } else if (err?.status) {
          this.error = `Unable to load jobs (HTTP ${err.status}). Check JOBS_API_KEY in the server environment.`;
        } else {
          this.error = 'Unable to reach the Jobs API. Check the proxy and JOBS_API_KEY.';
        }
      }
    });
  }

  private normalizeJobs(response: unknown): JobRecord[] {
    const collect = (value: unknown, depth = 0): JobRecord[] => {
      if (depth > 5 || value === null || value === undefined) return [];
      if (Array.isArray(value)) {
        return value.filter((item) => item && typeof item === 'object' && !Array.isArray(item)) as JobRecord[];
      }
      if (typeof value !== 'object') return [];

      const record = value as JobRecord;
      const keys = new Set(Object.keys(record).map((key) => this.normalizeKey(key)));
      if (keys.has('company') || keys.has('jobtitle') || keys.has('jobdescription')) return [record];
      return Object.values(record).flatMap((child) => collect(child, depth + 1));
    };

    return collect(response).slice(0, 20);
  }

  value(job: JobRecord, key: string): string {
    const wanted = this.normalizeKey(key);
    const entry = Object.entries(job).find(([field]) => this.normalizeKey(field) === wanted);
    const value = entry?.[1];
    if (value === undefined || value === null || value === '') return '';
    if (typeof value === 'object') return JSON.stringify(value) ?? '';
    return String(value);
  }

  title(job: JobRecord): string {
    return this.value(job, 'title') || this.value(job, 'job_title') || 'Job opening';
  }

  applyLink(job: JobRecord): string {
    const link = this.value(job, 'apply_link');
    return /^https?:\/\//i.test(link) ? link : '';
  }

  toggleJob(index: number): void {
    const next = new Set(this.expandedJobs);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    this.expandedJobs = next;
  }

  private normalizeKey(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
