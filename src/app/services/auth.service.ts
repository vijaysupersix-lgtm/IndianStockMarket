import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'ism-user';

  login(name: string): void {
    localStorage.setItem(this.storageKey, name.trim());
  }

  logout(): void {
    localStorage.removeItem(this.storageKey);
  }

  get userName(): string | null {
    return localStorage.getItem(this.storageKey);
  }

  get isLoggedIn(): boolean {
    return !!this.userName;
  }
}
