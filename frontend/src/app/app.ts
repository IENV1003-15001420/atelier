import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PwaBanner } from './shared/pwa-banner/pwa-banner';

@Component({
  imports: [RouterOutlet, PwaBanner],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('frontend');
}
