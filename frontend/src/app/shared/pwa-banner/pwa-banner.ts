import { Component, inject } from '@angular/core';
import { PwaService } from '../../services/pwa.service';

@Component({
  selector: 'app-pwa-banner',
  templateUrl: './pwa-banner.html'
})
export class PwaBanner {
  protected pwa = inject(PwaService);
}
