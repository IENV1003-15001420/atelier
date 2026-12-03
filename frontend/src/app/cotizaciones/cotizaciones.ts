import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../shared/sidebar/sidebar';
import { AtelierApiService } from '../services/atelier-api.service';

@Component({
  selector: 'app-cotizaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, SidebarComponent],
  templateUrl: './cotizaciones.html'
})
export class Cotizaciones implements OnInit {
  menuAbierto: boolean = true;
  tabActiva: 'pedidos' | 'fisico' | 'catalogo' | 'resenas' | 'mensajes' = 'pedidos';
  usuario: any = null;

  // Datos principales de Ventas
  pedidos: any[] = [];
  resenas: any[] = [];
  mensajes: any[] = [];
  kpis: any = {
    total_vendido: 0,
    total_pedidos: 0,
    pedidos_en_linea: 0,
    pedidos_fisicos: 0,
    pedidos_entregados: 0,
    ticket_promedio: 0,
    promedio_resenas: 0,
    total_resenas: 0
  };
  filtroEstado: string = 'Todos';
  cargando: boolean = true;

  // Catálogo e insumos para Venta Física y Alta de Muebles
  productos: any[] = [];
  accesorios: any[] = [];
  colores: any[] = [];
  materiales: any[] = [];

  // ==================== VENTA EN FISICO (MOSTRADOR VISUAL) ====================
  ventaFisica = {
    cliente_nombre: '',
    cliente_telefono: '',
    cliente_direccion: '',
    cliente_email: '',
    metodo_pago: 'Efectivo' as 'Efectivo' | 'Tarjeta Fisica'
  };

  filtroCategoriaPos: string = 'Todos';
  productoPosEditando: any = null;
  itemPos = {
    id_producto: 0,
    cantidad: 1,
    factor_tamano: 1.0,
    tamano_seleccionado: 'Estándar (100%)',
    color_seleccionado: 'Madera Natural',
    requiere_instalacion: false,
    accesorios_ids: [] as number[]
  };

  cotizacionPosActual: any = null;
  itemsVentaFisica: any[] = [];
  cotizandoPos: boolean = false;
  guardandoVentaFisica: boolean = false;

  tamanosOpciones = [
    { etiqueta: 'Compacto (80%)', factor: 0.8 },
    { etiqueta: 'Estándar (100%)', factor: 1.0 },
    { etiqueta: 'Grande (130%)', factor: 1.3 },
    { etiqueta: 'Extra Grande (160%)', factor: 1.6 },
    { etiqueta: 'Doble Medida (200%)', factor: 2.0 }
  ];

  // ==================== ALTA DE NUEVO MUEBLE Y RECETA ====================
  nuevoMueble = {
    nombre: '',
    categoria: 'Sala',
    descripcion: '',
    precio_venta: 4500,
    costo_instalacion: 500,
    largo_base_cm: 120,
    ancho_base_cm: 60,
    alto_base_cm: 75,
    color_base: 'Madera Natural',
    tiempo_estimado_horas: 10,
    requiere_instalacion: false,
    imagen_url: ''
  };

  materialReceta = {
    id_material: 0,
    cantidad_necesaria: 1,
    escala_con_tamano: true,
    id_rol_responsable: 6,
    instruccion_tecnica: 'Corte y armado en taller'
  };

  recetaNueva: any[] = [];
  subiendoFoto: boolean = false;
  guardandoMueble: boolean = false;

  // ==================== RESPUESTAS A MENSAJES DE CONTACTO ====================
  respuestasDraft: Record<number, string> = {};
  enviandoRespuestaId: number | null = null;

  // Avisos en pantalla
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
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.cargando = true;
    this.limpiarAvisos();

    this.api.getPanelVentas().subscribe({
      next: (res: any) => {
        this.cargando = false;
        if (res.success) {
          this.pedidos = res.pedidos || [];
          this.resenas = res.resenas || [];
          this.kpis = res.kpis || this.kpis;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.mensajeError = 'No se pudo cargar el panel de ventas. Verifica que Flask siga activo.';
        this.cdr.detectChanges();
      }
    });

    this.api.getCatalogo().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.productos = res.productos || [];
          this.accesorios = res.accesorios || [];
          this.colores = res.colores || [];
        }
        this.cdr.detectChanges();
      }
    });

    this.api.getPanelAlmacen().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.materiales = res.materiales || [];
          if (this.materiales.length > 0 && !this.materialReceta.id_material) {
            this.materialReceta.id_material = this.materiales[0].id_material;
          }
        }
        this.cdr.detectChanges();
      }
    });

    this.api.getMensajesContacto().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.mensajes = res.mensajes || [];
          for (const m of this.mensajes) {
            if (this.respuestasDraft[m.id_mensaje] === undefined) {
              this.respuestasDraft[m.id_mensaje] = m.respuesta || '';
            }
          }
        }
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'pedidos' | 'fisico' | 'catalogo' | 'resenas' | 'mensajes'): void {
    this.tabActiva = tab;
    this.limpiarAvisos();
  }

  get mensajesPendientesCount(): number {
    return this.mensajes.filter((m) => m.estado === 'Pendiente').length;
  }

  get pedidosFiltrados(): any[] {
    if (this.filtroEstado === 'Todos') return this.pedidos;
    return this.pedidos.filter((p) => p.estado_pedido === this.filtroEstado);
  }

  get categoriasPos(): string[] {
    const set = new Set<string>(['Todos']);
    for (const p of this.productos) {
      if (p.categoria) set.add(p.categoria);
    }
    return Array.from(set);
  }

  get productosPosFiltrados(): any[] {
    if (this.filtroCategoriaPos === 'Todos') return this.productos;
    return this.productos.filter((p) => p.categoria === this.filtroCategoriaPos);
  }

  claseEstado(estado: string): string {
    switch (estado) {
      case 'Validacion Almacen': return 'bg-amber-100 text-amber-800';
      case 'Esperando Insumos': return 'bg-orange-100 text-orange-800';
      case 'En Produccion': return 'bg-blue-100 text-blue-800';
      case 'Listo Envio': return 'bg-indigo-100 text-indigo-800';
      case 'En Ruta':
      case 'Instalando': return 'bg-purple-100 text-purple-800';
      case 'Entregado': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-700';
    }
  }

  // ==================== PERSONALIZADOR VISUAL DE MOSTRADOR ====================

  abrirPersonalizadorPos(producto: any): void {
    this.limpiarAvisos();
    this.productoPosEditando = producto;
    this.itemPos = {
      id_producto: producto.id_producto,
      cantidad: 1,
      factor_tamano: 1.0,
      tamano_seleccionado: 'Estándar (100%)',
      color_seleccionado: producto.color_base || 'Madera Natural',
      requiere_instalacion: Boolean(producto.requiere_instalacion),
      accesorios_ids: []
    };
    this.cotizacionPosActual = null;
    this.recalcularCotizacionPos();
  }

  cerrarPersonalizadorPos(): void {
    this.productoPosEditando = null;
    this.cotizacionPosActual = null;
  }

  seleccionarTamanoPos(etiqueta: string, factor: number): void {
    this.itemPos.tamano_seleccionado = etiqueta;
    this.itemPos.factor_tamano = factor;
    this.recalcularCotizacionPos();
  }

  alCambiarSliderTamanoPos(): void {
    const pct = Math.round(Number(this.itemPos.factor_tamano) * 100);
    this.itemPos.tamano_seleccionado = `A medida (${pct}%)`;
    this.recalcularCotizacionPos();
  }

  seleccionarColorPos(nombreColor: string): void {
    this.itemPos.color_seleccionado = nombreColor;
    this.recalcularCotizacionPos();
  }

  toggleAccesorioPos(idAcc: number): void {
    const idx = this.itemPos.accesorios_ids.indexOf(idAcc);
    if (idx >= 0) {
      this.itemPos.accesorios_ids.splice(idx, 1);
    } else {
      this.itemPos.accesorios_ids.push(idAcc);
    }
    this.recalcularCotizacionPos();
  }

  accesorioPosActivo(idAcc: number): boolean {
    return this.itemPos.accesorios_ids.includes(idAcc);
  }

  obtenerHexColor(nombre: string): string {
    const found = this.colores.find((c) => c.nombre === nombre);
    return found ? found.hex : '#c89d6c';
  }

  dimensionAjustadaPos(baseCm: number): number {
    return Math.round((Number(baseCm) || 0) * Number(this.itemPos.factor_tamano || 1));
  }

  escalaVisualPreviewPos(): number {
    return Math.min(1.12, Math.max(0.88, 0.78 + Number(this.itemPos.factor_tamano || 1) * 0.22));
  }

  recalcularCotizacionPos(): void {
    if (!this.productoPosEditando) return;
    this.cotizandoPos = true;
    this.api.cotizarMueble({
      id_producto: Number(this.itemPos.id_producto),
      cantidad: Number(this.itemPos.cantidad || 1),
      factor_tamano: Number(this.itemPos.factor_tamano || 1),
      tamano_seleccionado: this.itemPos.tamano_seleccionado,
      color_seleccionado: this.itemPos.color_seleccionado,
      requiere_instalacion: this.itemPos.requiere_instalacion,
      accesorios_ids: [...this.itemPos.accesorios_ids]
    }).subscribe({
      next: (res: any) => {
        this.cotizandoPos = false;
        if (res.success && res.cotizacion) {
          this.cotizacionPosActual = res.cotizacion;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cotizandoPos = false;
        this.cdr.detectChanges();
      }
    });
  }

  confirmarAgregarItemPos(): void {
    if (!this.cotizacionPosActual) return;
    this.itemsVentaFisica.push({
      ...this.cotizacionPosActual,
      accesorios_ids: [...this.itemPos.accesorios_ids]
    });
    this.mensajeExito = `"${this.cotizacionPosActual.producto_nombre}" agregado al ticket de mostrador.`;
    this.cerrarPersonalizadorPos();
    this.cdr.detectChanges();
  }

  quitarItemVentaFisica(index: number): void {
    this.itemsVentaFisica.splice(index, 1);
  }

  get totalVentaFisica(): number {
    return this.itemsVentaFisica.reduce((acc, it) => acc + Number(it.total_item || 0), 0);
  }

  registrarVentaFisica(): void {
    this.limpiarAvisos();
    if (!this.ventaFisica.cliente_nombre.trim() || !this.ventaFisica.cliente_direccion.trim()) {
      this.mensajeError = 'Ingresa al menos el nombre y la dirección de entrega del cliente.';
      return;
    }
    if (this.itemsVentaFisica.length === 0) {
      this.mensajeError = 'Agrega al menos un mueble a la venta de mostrador.';
      return;
    }

    this.guardandoVentaFisica = true;
    this.api.crearVentaFisica({
      cliente_nombre: this.ventaFisica.cliente_nombre.trim(),
      cliente_telefono: this.ventaFisica.cliente_telefono.trim(),
      cliente_direccion: this.ventaFisica.cliente_direccion.trim(),
      cliente_email: this.ventaFisica.cliente_email.trim(),
      metodo_pago: this.ventaFisica.metodo_pago,
      id_vendedor: this.usuario?.id_usuario || 3,
      items: this.itemsVentaFisica.map((it) => ({
        id_producto: it.id_producto,
        cantidad: it.cantidad,
        factor_tamano: it.factor_tamano,
        tamano_seleccionado: it.tamano_seleccionado,
        color_seleccionado: it.color_seleccionado,
        requiere_instalacion: it.requiere_instalacion,
        accesorios_ids: it.accesorios_ids || []
      }))
    }).subscribe({
      next: (res: any) => {
        this.guardandoVentaFisica = false;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.itemsVentaFisica = [];
          this.ventaFisica = {
            cliente_nombre: '',
            cliente_telefono: '',
            cliente_direccion: '',
            cliente_email: '',
            metodo_pago: 'Efectivo'
          };
          this.tabActiva = 'pedidos';
          this.cargarTodo();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoVentaFisica = false;
        this.mensajeError = err.error?.mensaje || 'Error al registrar la venta en físico.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== ALTA DE NUEVO MUEBLE Y RECETA ====================

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    this.subiendoFoto = true;
    this.limpiarAvisos();
    this.api.subirImagen(archivo).subscribe({
      next: (res: any) => {
        this.subiendoFoto = false;
        if (res.success) {
          this.nuevoMueble.imagen_url = res.url;
          this.mensajeExito = 'Fotografía subida correctamente.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.subiendoFoto = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo subir la fotografía.';
        this.cdr.detectChanges();
      }
    });
  }

  agregarMaterialAReceta(): void {
    this.limpiarAvisos();
    const idMat = Number(this.materialReceta.id_material);
    const cant = Number(this.materialReceta.cantidad_necesaria);
    if (!idMat || cant <= 0) {
      this.mensajeError = 'Selecciona un material y escribe una cantidad mayor a 0.';
      return;
    }

    const matInfo = this.materiales.find((m) => Number(m.id_material) === idMat);
    if (!matInfo) return;

    const existente = this.recetaNueva.find((r) => r.id_material === idMat);
    if (existente) {
      existente.cantidad_necesaria = Number((existente.cantidad_necesaria + cant).toFixed(2));
    } else {
      this.recetaNueva.push({
        id_material: idMat,
        material_nombre: matInfo.nombre,
        unidad_medida: matInfo.unidad_medida,
        cantidad_necesaria: cant,
        escala_con_tamano: this.materialReceta.escala_con_tamano,
        id_rol_responsable: Number(this.materialReceta.id_rol_responsable),
        instruccion_tecnica: this.materialReceta.instruccion_tecnica.trim() || 'Proceso de fabricación'
      });
    }

    this.materialReceta.cantidad_necesaria = 1;
    this.materialReceta.instruccion_tecnica = 'Corte y armado en taller';
  }

  quitarMaterialReceta(index: number): void {
    this.recetaNueva.splice(index, 1);
  }

  guardarNuevoMueble(): void {
    this.limpiarAvisos();
    if (!this.nuevoMueble.nombre.trim() || Number(this.nuevoMueble.precio_venta) <= 0) {
      this.mensajeError = 'Ingresa el nombre del mueble y un precio de venta válido.';
      return;
    }
    if (this.recetaNueva.length === 0) {
      this.mensajeError = 'Agrega al menos un material en la receta de fabricación.';
      return;
    }

    this.guardandoMueble = true;
    this.api.crearProductoConReceta({
      ...this.nuevoMueble,
      receta: this.recetaNueva
    }).subscribe({
      next: (res: any) => {
        this.guardandoMueble = false;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.nuevoMueble = {
            nombre: '',
            categoria: 'Sala',
            descripcion: '',
            precio_venta: 4500,
            costo_instalacion: 500,
            largo_base_cm: 120,
            ancho_base_cm: 60,
            alto_base_cm: 75,
            color_base: 'Madera Natural',
            tiempo_estimado_horas: 10,
            requiere_instalacion: false,
            imagen_url: ''
          };
          this.recetaNueva = [];
          this.cargarTodo();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoMueble = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo dar de alta el mueble.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== MENSAJES DE CONTACTO ====================

  responderMensaje(msg: any): void {
    this.limpiarAvisos();
    const texto = (this.respuestasDraft[msg.id_mensaje] || '').trim();
    if (!texto) {
      this.mensajeError = 'Escribe tu respuesta antes de enviarla al cliente.';
      return;
    }

    this.enviandoRespuestaId = msg.id_mensaje;
    this.api.responderMensajeContacto(msg.id_mensaje, texto, this.usuario?.id_usuario || 3).subscribe({
      next: (res: any) => {
        this.enviandoRespuestaId = null;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.cargarTodo();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoRespuestaId = null;
        this.mensajeError = err.error?.mensaje || 'No se pudo enviar la respuesta.';
        this.cdr.detectChanges();
      }
    });
  }

  limpiarAvisos(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
  }
}