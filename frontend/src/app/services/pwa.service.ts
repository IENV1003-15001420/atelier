import { Injectable, inject, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

@Injectable({ providedIn: 'root' })
export class PwaService {
  private swUpdate = inject(SwUpdate);
  private promptDiferido: BeforeInstallPromptEvent | null = null;

  readonly puedeInstalar = signal(false);
  readonly hayActualizacion = signal(false);
  readonly sinConexion = signal(typeof navigator !== 'undefined' && !navigator.onLine);

  constructor() {
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.promptDiferido = e as BeforeInstallPromptEvent;
      this.puedeInstalar.set(true);
    });
    window.addEventListener('appinstalled', () => {
      this.promptDiferido = null;
      this.puedeInstalar.set(false);
    });
    window.addEventListener('online', () => this.sinConexion.set(false));
    window.addEventListener('offline', () => this.sinConexion.set(true));

    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => this.hayActualizacion.set(true));
      // Revisa si hay versión nueva cada 30 min mientras la app está abierta.
      setInterval(() => this.swUpdate.checkForUpdate().catch(() => null), 30 * 60 * 1000);
    }
  }

  async instalar(): Promise<void> {
    if (!this.promptDiferido) return;
    await this.promptDiferido.prompt();
    await this.promptDiferido.userChoice;
    this.promptDiferido = null;
    this.puedeInstalar.set(false);
  }

  descartarInstalacion(): void {
    this.puedeInstalar.set(false);
  }

  actualizar(): void {
    this.swUpdate.activateUpdate().then(() => document.location.reload());
  }
}
