import { ApplicationConfig, importProvidersFrom, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { LucideAngularModule } from 'lucide-angular';
import { routes } from './app.routes';
import { PSC_ICONS } from './core/constants/psc-icons';
import { devUserInterceptor } from './core/services/product-api/dev-user.interceptor';
import { StudioBootstrapService } from './core/services/studio/studio-bootstrap.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideHttpClient(withInterceptors([devUserInterceptor])),
    importProvidersFrom(LucideAngularModule.pick(PSC_ICONS)),
    // Load the workspace from the API (when configured) before the first screen.
    provideAppInitializer(() => inject(StudioBootstrapService).load())
  ]
};
