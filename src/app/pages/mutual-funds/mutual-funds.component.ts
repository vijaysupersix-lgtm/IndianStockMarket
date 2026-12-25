import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-mutual-funds',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './mutual-funds.component.html',
  styleUrl: './mutual-funds.component.scss'
})
export class MutualFundsComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly userName = this.auth.userName ?? 'User';
  sectionOpen = false;

  toggleSection(): void {
    this.sectionOpen = !this.sectionOpen;
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
