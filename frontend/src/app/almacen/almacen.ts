import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../shared/sidebar/sidebar';
import { AtelierApiService } from '../services/atelier-api.service';

@Component({
  selector: 'app-almacen',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, SidebarComponent],
  templateUrl: './almacen.html'
})
export class AlmacenComponent implements OnInit {
  menuAbierto: boolean = true;
  tabActiva: 'pedidos' | 'inventario' | 'mermas' | 'requisiciones' = 'pedidos';
  usuario: any = null;
  cargando: boolean = true;

  // Datos desde MySQL
  pedidosPendientes: any[] = [];
  materiales: any[] = [];
  solicitudesExtra: any[] = [];
  requisiciones: any[] = [];
  proveedores: any[] = [];

  busquedaMaterial: string = '';

  // Modal de Petición a Compras
  mostrarModalCompra: boolean = false;
  reqCompra = {
    id_pedido: null as number | null,
    id_material: 0,
    id_proveedor: 1,
    cantidad: 1,
    unidad_solicitud: 'Unidad' as 'Unidad' | 'Caja',
    notas: ''
  };
  enviandoReq: boolean = false;
  procesandoPedidoId: number | null = null;
  procesandoSolicitudId: number | null = null;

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
    this.api.getPanelAlmacen().subscribe({
      next: (res: any) => {
        this.cargando = false;
        if (res.success) {
          this.pedidosPendientes = res.pedidos_pendientes || [];
          this.materiales = res.materiales || [];
          this.solicitudesExtra = res.solicitudes_extra || [];
          this.requisiciones = res.requisiciones || [];
          this.proveedores = res.proveedores || [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.mensajeError = 'No se pudo cargar el panel de Almacén. Verifica que Python siga activo.';
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'pedidos' | 'inventario' | 'mermas' | 'requisiciones'): void {
    this.tabActiva = tab;
    this.limpiarAvisos();
  }

  get solicitudesPendientesCount(): number {
    return this.solicitudesExtra.filter((s) => s.estado === 'Pendiente').length;
  }

  get stockBajoCount(): number {
    return this.materiales.filter((m) => Number(m.stock_actual) <= Number(m.stock_minimo)).length;
  }

  get materialesFiltrados(): any[] {
    const q = this.busquedaMaterial.trim().toLowerCase();
    if (!q) return this.materiales;
    return this.materiales.filter(
      (m) =>
        (m.nombre || '').toLowerCase().includes(q) ||
        (m.proveedor_nombre || '').toLowerCase().includes(q)
    );
  }

  get materialSeleccionadoReq(): any {
    return this.materiales.find((m) => Number(m.id_material) === Number(this.reqCompra.id_material)) || null;
  }

  get unidadesTotalesCalculadas(): number {
    const mat = this.materialSeleccionadoReq;
    const cant = Number(this.reqCompra.cantidad || 0);
    if (!mat || cant <= 0) return 0;
    if (this.reqCompra.unidad_solicitud === 'Caja') {
      return Number((cant * Number(mat.unidades_por_caja || 1)).toFixed(2));
    }
    return Number(cant.toFixed(2));
  }

  get costoEstimadoReq(): number {
    const mat = this.materialSeleccionadoReq;
    if (!mat) return 0;
    return Number((this.unidadesTotalesCalculadas * Number(mat.costo_unitario || 0)).toFixed(2));
  }

  // ==================== LIBERAR PEDIDO A PRODUCCION ====================

  liberarAProduccion(pedido: any): void {
    this.limpiarAvisos();
    if (!pedido.insumos_completos) {
      this.mensajeError = 'Aún faltan insumos para este pedido. Solicita primero los faltantes a Compras.';
      return;
    }

    this.procesandoPedidoId = pedido.id_pedido;
    this.api.liberarPedidoProduccion(pedido.id_pedido).subscribe({
      next: (res: any) => {
        this.procesandoPedidoId = null;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.procesandoPedidoId = null;
        this.mensajeError = err.error?.mensaje || 'No se pudo liberar el pedido a Producción.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== PETICION A COMPRAS ====================

  abrirModalCompra(material?: any, idPedido: number | null = null, cantidadSugerida?: number): void {
    this.limpiarAvisos();
    const matObj = material || this.materiales[0];
    if (!matObj) return;

    const usaCaja = Boolean(matObj.viene_en_caja) && Number(matObj.unidades_por_caja) > 1;
    this.reqCompra = {
      id_pedido: idPedido,
      id_material: Number(matObj.id_material),
      id_proveedor: Number(matObj.id_proveedor || this.proveedores[0]?.id_proveedor || 1),
      cantidad: cantidadSugerida && cantidadSugerida > 0 ? cantidadSugerida : 1,
      unidad_solicitud: usaCaja ? 'Caja' : 'Unidad',
      notas: idPedido ? `Faltante para Pedido #${idPedido}` : 'Reposición de inventario en almacén'
    };
    this.mostrarModalCompra = true;
  }

  alCambiarMaterialReq(): void {
    const mat = this.materialSeleccionadoReq;
    if (!mat) return;
    if (mat.id_proveedor) {
      this.reqCompra.id_proveedor = Number(mat.id_proveedor);
    }
    this.reqCompra.unidad_solicitud = mat.viene_en_caja && Number(mat.unidades_por_caja) > 1 ? 'Caja' : 'Unidad';
  }

  enviarPeticionCompras(): void {
    this.limpiarAvisos();
    if (!this.reqCompra.id_material || Number(this.reqCompra.cantidad) <= 0) {
      this.mensajeError = 'Selecciona un insumo y una cantidad mayor a 0.';
      return;
    }

    this.enviandoReq = true;
    this.api.crearRequisicionCompras({
      id_pedido: this.reqCompra.id_pedido,
      id_material: Number(this.reqCompra.id_material),
      id_proveedor: Number(this.reqCompra.id_proveedor),
      id_usuario_solicita: this.usuario?.id_usuario || 2,
      cantidad: Number(this.reqCompra.cantidad),
      unidad_solicitud: this.reqCompra.unidad_solicitud,
      notas: this.reqCompra.notas.trim()
    }).subscribe({
      next: (res: any) => {
        this.enviandoReq = false;
        if (res.success) {
          this.mostrarModalCompra = false;
          this.mensajeExito = res.mensaje;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoReq = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo enviar la petición a Compras.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== MATERIAL EXTRA POR MERMA (PRODUCCION -> ALMACEN) ====================

  responderExtra(sol: any, decision: 'Aceptada' | 'Rechazada'): void {
    this.limpiarAvisos();
    this.procesandoSolicitudId = sol.id_solicitud;
    this.api.responderSolicitudExtra(sol.id_solicitud, decision, this.usuario?.id_usuario || 2).subscribe({
      next: (res: any) => {
        this.procesandoSolicitudId = null;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.procesandoSolicitudId = null;
        this.mensajeError = err.error?.mensaje || 'No se pudo atender la solicitud de material extra.';
        this.cdr.detectChanges();
      }
    });
  }

  claseEstadoReq(estado: string): string {
    switch (estado) {
      case 'Solicitado': return 'bg-amber-100 text-amber-800';
      case 'Aprobado': return 'bg-blue-100 text-blue-800';
      case 'Surtida': return 'bg-emerald-100 text-emerald-800';
      case 'Cancelado': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  }

  limpiarAvisos(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
  }
}