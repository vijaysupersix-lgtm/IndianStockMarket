import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { LoginComponent } from './pages/login/login.component';
import { StockComponent } from './pages/stock/stock.component';
import { TrendingStocksComponent } from './pages/trending-stocks/trending-stocks.component';
import { IpoListComponent } from './pages/ipo-list/ipo-list.component';
import { CommoditiesComponent } from './pages/commodities/commodities.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'stock', component: StockComponent, canActivate: [authGuard] },
  { path: 'trending-stocks', component: TrendingStocksComponent, canActivate: [authGuard] },
  { path: 'ipo-list', component: IpoListComponent, canActivate: [authGuard] },
  { path: 'commodities', component: CommoditiesComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' }
];
