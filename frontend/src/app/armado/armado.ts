import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../shared/sidebar/sidebar';
import { AtelierApiService } from '../services/atelier-api.service';

@Component({
  selector: 'app-armado',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, SidebarComponent],
  templateUrl: './armado.html'
})
export class Armado implements OnInit {
  menuAbierto: boolean = true;
  tabActiva: 'activas' | 'terminadas' | 'mermas' | 'solicitudes' = 'activas';
  usuario: any = null;
  cargando: boolean = true;

  // Datos desde MySQL
  ordenes: any[] = [];
  materiales: any[] = [];
  solicitudesExtra: any[] = [];
  mermas: any[] = [];
  operarios: any[] = [];

  // Bitácora por etapas y mermas ligadas a cada proceso
  etapasPorDetalle: Record<number, any[]> = {};
  solicitudesPorDetalle: Record<number, any[]> = {};
  nuevaEtapaForm: Record<number, { etapa: string; id_operario: number | null; horas: number }> = {};

  // Edición de una etapa ya guardada
  editandoEtapaId: number | null = null;
  formEditarEtapa = {
    id_operario: null as number | null,
    horas: 1
  };
  guardandoEtapaDetalleId: number | null = null;
  guardandoEdicion: boolean = false;

  // 3 etapas activas del taller
  fasesTaller: string[] = ['Corte y Armado', 'Barnizado y Secado', 'Control Calidad'];
  tiposMerma: string[] = [
    'Madera con nudo/fractura',
    'Error de corte / medida',
    'Derrame de barniz / resina',
    'Herraje o pieza dañada',
    'Desperdicio por lijado/acabado',
    'Otro'
  ];

  // Modal: Pedir Material Adicional a Almacén por Merma
  ordenExtra: any = null;
  formExtra = {
    etapa_proceso: 'Corte y Armado',
    id_material: 0,
    cantidad_solicitada: 1,
    motivo: ''
  };
  enviandoExtra: boolean = false;

  // Modal: Finalizar Producto y Registrar Mermas
  ordenFinalizar: any = null;
  horasFinalizar: number = 0;
  huboMerma: boolean = false;
  mermaTemp = {
    id_material: 0,
    tipo_merma: 'Madera con nudo/fractura',
    cantidad_merma: 0.5,
    motivo: ''
  };
  mermasFinalizar: any[] = [];
  finalizando: boolean = false;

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
    this.api.getPanelProduccion().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.ordenes = res.ordenes || [];
          this.materiales = res.materiales || [];
          this.solicitudesExtra = res.solicitudes_extra || [];
          this.mermas = res.mermas || [];
          this.operarios = res.operarios || [];
        }
        this.cargarEtapas();
      },
      error: () => {
        this.cargando = false;
        this.mensajeError = 'No se pudo cargar el panel de Producción. Verifica que Python siga corriendo.';
        this.cdr.detectChanges();
      }
    });
  }

  cargarEtapas(): void {
    this.api.getEtapasProduccion().subscribe({
      next: (res: any) => {
        this.cargando = false;
        const mapaEtapas: Record<number, any[]> = {};
        const mapaSolicitudes: Record<number, any[]> = {};

        if (res.success) {
          for (const e of (res.etapas || [])) {
            const idDet = Number(e.id_detalle);
            if (!mapaEtapas[idDet]) mapaEtapas[idDet] = [];
            mapaEtapas[idDet].push(e);
          }
          for (const s of (res.solicitudes_extra || [])) {
            const idDet = Number(s.id_detalle);
            if (!mapaSolicitudes[idDet]) mapaSolicitudes[idDet] = [];
            mapaSolicitudes[idDet].push(s);
          }
        }

        this.etapasPorDetalle = mapaEtapas;
        this.solicitudesPorDetalle = mapaSolicitudes;
        this.inicializarFormulariosNuevasEtapas();
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.inicializarFormulariosNuevasEtapas();
        this.cdr.detectChanges();
      }
    });
  }

  inicializarFormulariosNuevasEtapas(): void {
    for (const o of this.ordenes) {
      const disponibles = this.etapasDisponibles(o.id_detalle);
      const actual = this.nuevaEtapaForm[o.id_detalle];
      const etapaValida = actual && disponibles.includes(actual.etapa)
        ? actual.etapa
        : (disponibles[0] || '');

      this.nuevaEtapaForm[o.id_detalle] = {
        etapa: etapaValida,
        id_operario: actual?.id_operario ?? o.id_operario_asignado ?? this.operarios[0]?.id_usuario ?? null,
        horas: actual?.horas && actual.horas > 0 ? actual.horas : 1
      };
    }
  }

  cambiarTab(tab: 'activas' | 'terminadas' | 'mermas' | 'solicitudes'): void {
    this.tabActiva = tab;
    this.limpiarAvisos();
  }

  get ordenesActivas(): any[] {
    return this.ordenes.filter((o) => o.fase_kanban !== 'Terminado');
  }

  get ordenesTerminadas(): any[] {
    return this.ordenes.filter((o) => o.fase_kanban === 'Terminado');
  }

  get costoTotalMermas(): number {
    return this.mermas.reduce((acc, m) => acc + Number(m.costo_merma || 0), 0);
  }

  // ==================== BITACORA DE ETAPAS Y HORAS ACUMULADAS ====================

  etapasGuardadas(idDetalle: number): any[] {
    return this.etapasPorDetalle[idDetalle] || [];
  }

  etapasDisponibles(idDetalle: number): string[] {
    const usadas = this.etapasGuardadas(idDetalle).map((e) => e.etapa);
    return this.fasesTaller.filter((f) => !usadas.includes(f));
  }

  totalHorasAcumuladas(orden: any): number {
    const lista = this.etapasGuardadas(orden.id_detalle);
    if (lista.length > 0) {
      const suma = lista.reduce((acc, e) => acc + Number(e.horas || 0), 0);
      return Number(suma.toFixed(2));
    }
    return Number(orden.horas_invertidas || 0);
  }

  solicitudesDeOrden(idDetalle: number): any[] {
    return this.solicitudesPorDetalle[idDetalle] || [];
  }

  mermasPorEtapa(idDetalle: number, etapa: string): any[] {
    return this.solicitudesDeOrden(idDetalle).filter((s) => s.etapa_proceso === etapa);
  }

  mermasSinEtapa(idDetalle: number): any[] {
    return this.solicitudesDeOrden(idDetalle).filter((s) => !s.etapa_proceso);
  }

  guardarNuevaEtapa(orden: any): void {
    this.limpiarAvisos();
    const form = this.nuevaEtapaForm[orden.id_detalle];
    if (!form || !form.etapa) {
      this.mensajeError = 'Ya no quedan etapas pendientes por registrar en este mueble.';
      return;
    }
    if (Number(form.horas) <= 0) {
      this.mensajeError = 'Ingresa un número de horas mayor a 0.';
      return;
    }

    this.guardandoEtapaDetalleId = orden.id_detalle;
    this.api.registrarEtapaProduccion({
      id_detalle: orden.id_detalle,
      etapa: form.etapa,
      id_operario: form.id_operario || this.usuario?.id_usuario || null,
      horas: Number(form.horas)
    }).subscribe({
      next: (res: any) => {
        this.guardandoEtapaDetalleId = null;
        if (res.success) {
          this.mensajeExito = `Pedido #${orden.id_pedido} (${orden.producto_nombre}): ${res.mensaje}`;
          this.nuevaEtapaForm[orden.id_detalle].horas = 1;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoEtapaDetalleId = null;
        this.mensajeError = err.error?.mensaje || 'No se pudo guardar la etapa.';
        this.cdr.detectChanges();
      }
    });
  }

  iniciarEdicionEtapa(etapaRow: any): void {
    this.limpiarAvisos();
    this.editandoEtapaId = etapaRow.id_etapa;
    this.formEditarEtapa = {
      id_operario: etapaRow.id_operario ?? null,
      horas: Number(etapaRow.horas || 1)
    };
  }

  cancelarEdicionEtapa(): void {
    this.editandoEtapaId = null;
  }

  guardarEdicionEtapa(etapaRow: any): void {
    this.limpiarAvisos();
    if (Number(this.formEditarEtapa.horas) <= 0) {
      this.mensajeError = 'Las horas deben ser mayores a 0.';
      return;
    }

    this.guardandoEdicion = true;
    this.api.editarEtapaProduccion(etapaRow.id_etapa, {
      id_operario: this.formEditarEtapa.id_operario,
      horas: Number(this.formEditarEtapa.horas)
    }).subscribe({
      next: (res: any) => {
        this.guardandoEdicion = false;
        if (res.success) {
          this.editandoEtapaId = null;
          this.mensajeExito = res.mensaje;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoEdicion = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo actualizar la etapa.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== PEDIR MATERIAL ADICIONAL A ALMACEN ====================

  abrirModalExtra(orden: any): void {
    this.limpiarAvisos();
    this.ordenExtra = orden;
    const etapaActiva = this.nuevaEtapaForm[orden.id_detalle]?.etapa
      || this.etapasGuardadas(orden.id_detalle).slice(-1)[0]?.etapa
      || 'Corte y Armado';

    this.formExtra = {
      etapa_proceso: etapaActiva,
      id_material: this.materiales[0]?.id_material || 0,
      cantidad_solicitada: 1,
      motivo: ''
    };
  }

  cerrarModalExtra(): void {
    this.ordenExtra = null;
  }

  enviarSolicitudExtra(): void {
    this.limpiarAvisos();
    if (!this.ordenExtra || !this.formExtra.id_material || Number(this.formExtra.cantidad_solicitada) <= 0 || !this.formExtra.motivo.trim()) {
      this.mensajeError = 'Selecciona el proceso, el material, una cantidad mayor a 0 y explica el motivo de la merma.';
      return;
    }

    this.enviandoExtra = true;
    this.api.solicitarMaterialExtraConEtapa({
      id_detalle: this.ordenExtra.id_detalle,
      etapa_proceso: this.formExtra.etapa_proceso,
      id_material: Number(this.formExtra.id_material),
      cantidad_solicitada: Number(this.formExtra.cantidad_solicitada),
      motivo: this.formExtra.motivo.trim(),
      id_usuario_solicita: this.usuario?.id_usuario || 6
    }).subscribe({
      next: (res: any) => {
        this.enviandoExtra = false;
        if (res.success) {
          this.ordenExtra = null;
          this.mensajeExito = res.mensaje + ' Almacén podrá aceptarla y descontar el insumo.';
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoExtra = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo enviar la solicitud de material extra.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== FINALIZAR PRODUCTO Y REGISTRAR MERMAS ====================

  abrirModalFinalizar(orden: any): void {
    this.limpiarAvisos();
    this.ordenFinalizar = orden;
    this.horasFinalizar = this.totalHorasAcumuladas(orden) || 1;
    this.huboMerma = false;
    this.mermasFinalizar = [];
    this.mermaTemp = {
      id_material: this.materiales[0]?.id_material || 0,
      tipo_merma: this.tiposMerma[0],
      cantidad_merma: 0.5,
      motivo: ''
    };
  }

  cerrarModalFinalizar(): void {
    this.ordenFinalizar = null;
    this.mermasFinalizar = [];
  }

  agregarMermaALista(): void {
    this.limpiarAvisos();
    const idMat = Number(this.mermaTemp.id_material);
    const cant = Number(this.mermaTemp.cantidad_merma);
    if (!idMat || cant <= 0 || !this.mermaTemp.motivo.trim()) {
      this.mensajeError = 'Para registrar una merma indica material, cantidad mayor a 0 y el por qué ocurrió.';
      return;
    }
    const matInfo = this.materiales.find((m) => Number(m.id_material) === idMat);
    this.mermasFinalizar.push({
      id_material: idMat,
      material_nombre: matInfo?.nombre || 'Material',
      unidad_medida: matInfo?.unidad_medida || '',
      tipo_merma: this.mermaTemp.tipo_merma,
      cantidad_merma: cant,
      motivo: this.mermaTemp.motivo.trim()
    });
    this.mermaTemp.cantidad_merma = 0.5;
    this.mermaTemp.motivo = '';
  }

  quitarMermaLista(index: number): void {
    this.mermasFinalizar.splice(index, 1);
  }

  confirmarFinalizarProducto(): void {
    this.limpiarAvisos();
    if (!this.ordenFinalizar) return;

    if (this.huboMerma && this.mermasFinalizar.length === 0) {
      if (this.mermaTemp.id_material && Number(this.mermaTemp.cantidad_merma) > 0 && this.mermaTemp.motivo.trim()) {
        this.agregarMermaALista();
      } else {
        this.mensajeError = 'Indicaste que hubo merma: registra al menos un insumo con cantidad y motivo, o desmarca la casilla.';
        return;
      }
    }

    this.finalizando = true;
    this.api.finalizarProducto(this.ordenFinalizar.id_detalle, {
      horas_invertidas: Number(this.horasFinalizar || 0),
      id_usuario_reporta: this.usuario?.id_usuario || 6,
      mermas: this.huboMerma ? this.mermasFinalizar : []
    }).subscribe({
      next: (res: any) => {
        this.finalizando = false;
        if (res.success) {
          this.cerrarModalFinalizar();
          this.mensajeExito = res.mensaje;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.finalizando = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo finalizar el producto.';
        this.cdr.detectChanges();
      }
    });
  }

  claseFase(fase: string): string {
    switch (fase) {
      case 'Pendiente': return 'bg-amber-100 text-amber-800';
      case 'Corte y Armado': return 'bg-blue-100 text-blue-800';
      case 'Barnizado y Secado': return 'bg-purple-100 text-purple-800';
      case 'Control Calidad': return 'bg-indigo-100 text-indigo-800';
      case 'Terminado': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-700';
    }
  }

  limpiarAvisos(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
  }
}