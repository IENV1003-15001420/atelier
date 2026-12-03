import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../shared/sidebar/sidebar';
import { AtelierApiService } from '../services/atelier-api.service';

@Component({
  selector: 'app-logistica',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, SidebarComponent],
  templateUrl: './logistica.html'
})
export class Logistica implements OnInit {
  menuAbierto: boolean = true;
  tabActiva: 'envios' | 'terminados' = 'envios';
  usuario: any = null;
  cargando: boolean = true;

  // Datos desde MySQL
  productosTerminados: any[] = [];
  envios: any[] = [];
  choferes: any[] = [];
  instaladores: any[] = [];
  resumen: any = {
    terminados_disponibles: 0,
    en_ruta: 0,
    programados: 0,
    entregados: 0
  };

  filtroEnvio: string = 'Todos';
  procesandoEnvioId: number | null = null;

  // Avisos
  mensajeExito: string = '';
  mensajeError: string = '';

  constructor(
    private api: AtelierApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const raw = localStorage.getItem('usuario_atelier');
    if (raw) {
      try {
        this.usuario = JSON.parse(raw);
      } catch {
        this.usuario = null;
      }
    }
    this.cargarPanel();
  }

  cargarPanel(): void {
    this.cargando = true;
    this.api.getPanelLogistica().subscribe({
      next: (res: any) => {
        this.cargando = false;
        if (res.success) {
          this.productosTerminados = res.productos_terminados || [];
          this.envios = res.envios || [];
          this.choferes = res.choferes || [];
          this.instaladores = res.instaladores || [];
          this.resumen = res.resumen || this.resumen;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.mensajeError = 'No se pudo cargar el panel de Logística.';
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'envios' | 'terminados'): void {
    this.tabActiva = tab;
    this.limpiarAvisos();
  }

  get enviosFiltrados(): any[] {
    if (this.filtroEnvio === 'Todos') return this.envios;
    return this.envios.filter((e) => e.estado_entrega === this.filtroEnvio);
  }

  actualizarEnvio(envio: any, nuevoEstado?: string): void {
    this.limpiarAvisos();
    const estadoFinal = nuevoEstado || envio.estado_entrega;
    this.procesandoEnvioId = envio.id_envio;

    this.api.actualizarEnvioLogistica(envio.id_envio, {
      id_chofer: envio.id_chofer || null,
      id_instalador: envio.id_instalador || null,
      fecha_programada: envio.fecha_input || '',
      estado_entrega: estadoFinal
    }).subscribe({
      next: (res: any) => {
        this.procesandoEnvioId = null;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.procesandoEnvioId = null;
        this.mensajeError = err.error?.mensaje || 'No se pudo actualizar el envío.';
        this.cdr.detectChanges();
      }
    });
  }

  claseEstadoEntrega(estado: string): string {
    switch (estado) {
      case 'Programado': return 'bg-amber-100 text-amber-800';
      case 'En Ruta': return 'bg-blue-100 text-blue-800';
      case 'Instalando': return 'bg-purple-100 text-purple-800';
      case 'Finalizado': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-700';
    }
  }

  claseEstadoTerminado(estado: string): string {
    switch (estado) {
      case 'Disponible': return 'bg-indigo-100 text-indigo-800';
      case 'En Ruta': return 'bg-blue-100 text-blue-800';
      case 'Entregado': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-700';
    }
  }

  limpiarAvisos(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
  }
}