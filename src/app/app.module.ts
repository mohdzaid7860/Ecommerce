import { APP_INITIALIZER, NgModule } from '@angular/core';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { AuthService } from './core/auth/auth.service';
import { HttpErrorInterceptor } from './core/interceptors/http-error.interceptor';
import { StoreSettingsService } from './core/services/store-settings.service';
import { SharedModule } from './shared/shared.module';
import { StorefrontLayoutComponent } from './layouts/storefront-layout/storefront-layout.component';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

export function initializeApp(
  authService: AuthService,
  settingsService: StoreSettingsService
): () => Promise<void> {
  return async () => {
    await Promise.all([
      authService.init().catch(() => undefined),
      settingsService.loadSettings().catch(() => undefined)
    ]);
  };
}

@NgModule({
  declarations: [AppComponent, StorefrontLayoutComponent],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    SharedModule,
    AppRoutingModule
  ],
  providers: [
    {
      provide: APP_INITIALIZER,
      useFactory: initializeApp,
      deps: [AuthService, StoreSettingsService],
      multi: true
    },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: HttpErrorInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
