import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../shared/sidebar/sidebar';
import { AtelierApiService } from '../services/atelier-api.service';

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, SidebarComponent],
  templateUrl: './compras.html'
})
export class ComprasComponent implements OnInit {
  menuAbierto: boolean = true;
  tabActiva: 'requisiciones' | 'proveedores' | 'insumos' = 'requisiciones';
  usuario: any = null;
  cargando: boolean = true;

  // Datos desde MySQL
  requisiciones: any[] = [];
  proveedores: any[] = [];
  materiales: any[] = [];
  resumen: any = {
    pendientes: 0,
    surtidas: 0,
    gasto_total: 0,
    total_proveedores: 0,
    total_insumos: 0
  };

  filtroEstado: string = 'Todos';
  actualizandoId: number | null = null;

  // Alta de Proveedor
  nuevoProveedor = {
    nombre_empresa: '',
    contacto: '',
    telefono: '',
    email: '',
    categoria_insumo: 'Madera Sólida y Tablones'
  };
  guardandoProveedor: boolean = false;

  // Alta de Producto / Insumo (con soporte para cajas)
  nuevoMaterial = {
    nombre: '',
    unidad_medida: 'Piezas',
    viene_en_caja: false,
    unidades_por_caja: 1,
    stock_actual: 0,
    stock_minimo: 5,
    costo_unitario: 100,
    id_proveedor: 0
  };
  guardandoMaterial: boolean = false;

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
    this.api.getPanelCompras().subscribe({
      next: (res: any) => {
        this.cargando = false;
        if (res.success) {
          this.requisiciones = res.requisiciones || [];
          this.proveedores = res.proveedores || [];
          this.materiales = res.materiales || [];
          this.resumen = res.resumen || this.resumen;
          if (this.proveedores.length > 0 && !this.nuevoMaterial.id_proveedor) {
            this.nuevoMaterial.id_proveedor = this.proveedores[0].id_proveedor;
          }
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.mensajeError = 'No se pudo cargar el panel de Compras.';
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'requisiciones' | 'proveedores' | 'insumos'): void {
    this.tabActiva = tab;
    this.limpiarAvisos();
  }

  get requisicionesFiltradas(): any[] {
    if (this.filtroEstado === 'Todos') return this.requisiciones;
    return this.requisiciones.filter((r) => r.estado === this.filtroEstado);
  }

  cambiarEstadoCompra(req: any, nuevoEstado: string): void {
    this.limpiarAvisos();
    this.actualizandoId = req.id_compra;
    this.api.actualizarEstadoCompra(req.id_compra, nuevoEstado).subscribe({
      next: (res: any) => {
        this.actualizandoId = null;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.actualizandoId = null;
        this.mensajeError = err.error?.mensaje || 'No se pudo actualizar el estatus de la compra.';
        this.cdr.detectChanges();
      }
    });
  }

  guardarProveedor(): void {
    this.limpiarAvisos();
    if (!this.nuevoProveedor.nombre_empresa.trim()) {
      this.mensajeError = 'Ingresa el nombre de la empresa proveedora.';
      return;
    }

    this.guardandoProveedor = true;
    this.api.crearProveedor({
      nombre_empresa: this.nuevoProveedor.nombre_empresa.trim(),
      contacto: this.nuevoProveedor.contacto.trim(),
      telefono: this.nuevoProveedor.telefono.trim(),
      email: this.nuevoProveedor.email.trim(),
      categoria_insumo: this.nuevoProveedor.categoria_insumo.trim()
    }).subscribe({
      next: (res: any) => {
        this.guardandoProveedor = false;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.nuevoProveedor = {
            nombre_empresa: '',
            contacto: '',
            telefono: '',
            email: '',
            categoria_insumo: 'Madera Sólida y Tablones'
          };
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoProveedor = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo registrar el proveedor.';
        this.cdr.detectChanges();
      }
    });
  }

  alCambiarVieneEnCaja(): void {
    if (!this.nuevoMaterial.viene_en_caja) {
      this.nuevoMaterial.unidades_por_caja = 1;
    } else if (Number(this.nuevoMaterial.unidades_por_caja) <= 1) {
      this.nuevoMaterial.unidades_por_caja = 100;
    }
  }

  guardarMaterial(): void {
    this.limpiarAvisos();
    if (!this.nuevoMaterial.nombre.trim()) {
      this.mensajeError = 'Ingresa el nombre del producto / insumo.';
      return;
    }
    if (this.nuevoMaterial.viene_en_caja && Number(this.nuevoMaterial.unidades_por_caja) < 2) {
      this.mensajeError = 'Si el insumo viene en caja, indica cuántas piezas trae cada caja (mínimo 2).';
      return;
    }

    this.guardandoMaterial = true;
    this.api.crearMaterial({
      ...this.nuevoMaterial,
      nombre: this.nuevoMaterial.nombre.trim(),
      id_proveedor: this.nuevoMaterial.id_proveedor ? Number(this.nuevoMaterial.id_proveedor) : null
    }).subscribe({
      next: (res: any) => {
        this.guardandoMaterial = false;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.nuevoMaterial = {
            nombre: '',
            unidad_medida: 'Piezas',
            viene_en_caja: false,
            unidades_por_caja: 1,
            stock_actual: 0,
            stock_minimo: 5,
            costo_unitario: 100,
            id_proveedor: this.proveedores[0]?.id_proveedor || 0
          };
          this.cargarPanel();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoMaterial = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo dar de alta el insumo.';
        this.cdr.detectChanges();
      }
    });
  }

  claseEstado(estado: string): string {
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