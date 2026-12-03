import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AtelierApiService } from '../services/atelier-api.service';
import { rutaInicioPorRol } from '../guards/role.guard';

@Component({
  selector: 'app-ecommerce',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './ecommerce.html'
})
export class EcommerceComponent implements OnInit {
  vistaActiva: 'inicio' | 'catalogo' | 'carrito' | 'pedidos' = 'inicio';
  usuario: any = null;

  // Catálogo y configuración de personalización (3 colores, 3 accesorios y matriz de fotos)
  productos: any[] = [];
  accesorios: any[] = [];
  accesoriosConFoto: any[] = [];
  colores: any[] = [];
  configPersonalizacion: Record<string, any> = {};
  categoriaSeleccionada: string = 'Todos';
  cargandoCatalogo: boolean = true;

  // Carrito reactivo (desde AtelierApiService)
  carrito: any[] = [];

  // Personalizador y Cotizador
  productoEditando: any = null;
  factorTamano: number = 1.0;
  tamanoEtiqueta: string = 'Estándar (100%)';
  colorSeleccionado: string = 'Madera Natural';
  accesoriosSeleccionados: number[] = [];
  requiereInstalacion: boolean = false;
  cantidadPersonalizar: number = 1;
  cotizacionActual: any = null;
  cargandoCotizacion: boolean = false;

  tamanosPredefinidos = [
    { etiqueta: 'Compacto (80%)', factor: 0.8 },
    { etiqueta: 'Estándar (100%)', factor: 1.0 },
    { etiqueta: 'Grande (130%)', factor: 1.3 },
    { etiqueta: 'Extra Grande (160%)', factor: 1.6 },
    { etiqueta: 'Doble Medida (200%)', factor: 2.0 }
  ];

  // Modal de Pago Ficticio
  mostrarModalPago: boolean = false;
  direccionEntrega: string = '';
  tarjetaTitular: string = '';
  tarjetaNumero: string = '';
  tarjetaExp: string = '';
  tarjetaCvv: string = '';
  procesandoPago: boolean = false;

  // Mis Pedidos y Reseñas
  misPedidos: any[] = [];
  cargandoPedidos: boolean = false;
  resenasDraft: Record<number, { calificacion: number; comentario: string }> = {};

  // Formulario de contacto
  contactoNombre: string = '';
  contactoCorreo: string = '';
  contactoMensaje: string = '';
  contactoEnviado: boolean = false;

  // Avisos en pantalla
  mensajeExito: string = '';
  mensajeError: string = '';

  constructor(
    private api: AtelierApiService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarUsuario();

    // Si el usuario tiene sesión activa pero su rol NO es Administrador, Cliente ni Ventas,
    // lo regresamos de inmediato a su módulo interno.
    if (this.usuario && !this.puedeComprar) {
      this.irAPanelInterno();
      return;
    }

    this.api.carrito$.subscribe((items) => {
      this.carrito = items;
      this.cdr.detectChanges();
    });
    this.cargarCatalogo();
  }

  /** Solo visitantes sin sesión (para loguearse como cliente), Administrador, Cliente y Ventas pueden comprar */
 get puedeComprar(): boolean {
    if (!this.usuario) return true;
    return [1, 3, 5].includes(Number(this.usuario.id_rol));
  }

  cargarUsuario(): void {
    const raw = localStorage.getItem('usuario_atelier');
    if (raw) {
      try {
        this.usuario = JSON.parse(raw);
        this.direccionEntrega = this.usuario.direccion || '';
        this.tarjetaTitular = this.usuario.nombre || '';
      } catch {
        this.usuario = null;
      }
    }
  }

  irAPanelInterno(): void {
    if (this.usuario) {
      this.router.navigate([rutaInicioPorRol(this.usuario.id_rol)]);
    }
  }

  cerrarSesion(): void {
    localStorage.removeItem('usuario_atelier');
    this.usuario = null;
    this.misPedidos = [];
    this.vistaActiva = 'inicio';
    this.cdr.detectChanges();
  }

  cambiarVista(vista: 'inicio' | 'catalogo' | 'carrito' | 'pedidos'): void {
    if ((vista === 'carrito' || vista === 'pedidos') && !this.puedeComprar) {
      return;
    }
    this.vistaActiva = vista;
    this.limpiarAvisos();
    if (vista === 'pedidos') {
      this.cargarMisPedidos();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  irASeccionInicio(idSeccion: string): void {
    this.vistaActiva = 'inicio';
    this.cdr.detectChanges();
    setTimeout(() => {
      const el = document.getElementById(idSeccion);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }

  cargarCatalogo(): void {
    this.cargandoCatalogo = true;
    this.api.getCatalogo().subscribe({
      next: (res: any) => {
        this.cargandoCatalogo = false;
        if (res.success) {
          this.productos = res.productos || [];
          this.accesorios = res.accesorios || [];
          this.colores = res.colores || [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargandoCatalogo = false;
        this.mensajeError = 'No se pudo cargar el catálogo. Verifica que Python esté corriendo en el puerto 5001.';
        this.cdr.detectChanges();
      }
    });

    this.api.getConfigPersonalizacion().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.configPersonalizacion = res.config_por_producto || {};
          this.accesoriosConFoto = res.accesorios || [];
        }
        this.cdr.detectChanges();
      }
    });
  }

  get categorias(): string[] {
    const set = new Set<string>(['Todos']);
    for (const p of this.productos) {
      if (p.categoria) set.add(p.categoria);
    }
    return Array.from(set);
  }

  get productosFiltrados(): any[] {
    if (this.categoriaSeleccionada === 'Todos') return this.productos;
    return this.productos.filter((p) => p.categoria === this.categoriaSeleccionada);
  }

  // ==================== PERSONALIZADOR POR PRODUCTO (3 COLORES + 3 ACCESORIOS + FOTOS) ====================

  get coloresDelProducto(): any[] {
    if (!this.productoEditando) return this.colores.slice(0, 3);
    const cfg = this.configPersonalizacion[String(this.productoEditando.id_producto)];
    if (cfg && cfg.colores?.length) {
      return cfg.colores.slice(0, 3);
    }
    return this.colores.slice(0, 3);
  }

  get accesoriosDelProducto(): any[] {
    const baseAcc = this.accesoriosConFoto.length > 0 ? this.accesoriosConFoto : this.accesorios;
    if (!this.productoEditando) return baseAcc.slice(0, 3);
    const cfg = this.configPersonalizacion[String(this.productoEditando.id_producto)];
    if (cfg && cfg.accesorios_ids?.length) {
      const permitidos = cfg.accesorios_ids.slice(0, 3).map(Number);
      return baseAcc.filter((a: any) => permitidos.includes(Number(a.id_accesorio)));
    }
    return baseAcc.slice(0, 3);
  }

  imagenPersonalizadaActual(): string {
    if (!this.productoEditando) return '/mesa-centro.jpg';
    const cfg = this.configPersonalizacion[String(this.productoEditando.id_producto)];
    const combs = cfg?.combinaciones || [];

    if (combs.length > 0) {
      const claveActual = (this.accesoriosSeleccionados || [])
        .map(Number)
        .sort((a: number, b: number) => a - b)
        .join(',');

      const exacta = combs.find(
        (c: any) => c.color_nombre === this.colorSeleccionado && (c.accesorios_clave || '') === claveActual
      );
      if (exacta?.imagen_url) return exacta.imagen_url;

      const baseColor = combs.find(
        (c: any) => c.color_nombre === this.colorSeleccionado && (c.accesorios_clave || '') === ''
      );
      if (baseColor?.imagen_url) return baseColor.imagen_url;

      const cualquieraColor = combs.find((c: any) => c.color_nombre === this.colorSeleccionado && c.imagen_url);
      if (cualquieraColor?.imagen_url) return cualquieraColor.imagen_url;
    }

    return this.productoEditando.imagen_url || '/mesa-centro.jpg';
  }

  tieneImagenRealCombinacion(): boolean {
    if (!this.productoEditando) return false;
    const cfg = this.configPersonalizacion[String(this.productoEditando.id_producto)];
    const combs = cfg?.combinaciones || [];
    return combs.some((c: any) => c.color_nombre === this.colorSeleccionado && !!c.imagen_url);
  }

  abrirPersonalizador(producto: any): void {
    this.limpiarAvisos();
    this.productoEditando = producto;
    this.factorTamano = 1.0;
    this.tamanoEtiqueta = 'Estándar (100%)';

    const coloresDisp = this.coloresDelProducto;
    const existeBase = coloresDisp.some((c) => c.nombre === producto.color_base);
    this.colorSeleccionado = existeBase
      ? producto.color_base
      : (coloresDisp[0]?.nombre || producto.color_base || 'Madera Natural');

    this.accesoriosSeleccionados = [];
    this.requiereInstalacion = Boolean(producto.requiere_instalacion);
    this.cantidadPersonalizar = 1;
    this.cotizacionActual = null;
    this.recalcularCotizacion();
  }

  cerrarPersonalizador(): void {
    this.productoEditando = null;
    this.cotizacionActual = null;
  }

  seleccionarTamanoPredefinido(etiqueta: string, factor: number): void {
    this.tamanoEtiqueta = etiqueta;
    this.factorTamano = factor;
    this.recalcularCotizacion();
  }

  alCambiarSliderTamano(): void {
    const pct = Math.round(this.factorTamano * 100);
    this.tamanoEtiqueta = `A medida (${pct}%)`;
    this.recalcularCotizacion();
  }

  seleccionarColor(nombreColor: string): void {
    this.colorSeleccionado = nombreColor;
    this.recalcularCotizacion();
  }

  toggleAccesorio(idAccesorio: number): void {
    const id = Number(idAccesorio);
    const idx = this.accesoriosSeleccionados.indexOf(id);
    if (idx >= 0) {
      this.accesoriosSeleccionados.splice(idx, 1);
    } else {
      this.accesoriosSeleccionados.push(id);
    }
    this.recalcularCotizacion();
  }

  accesorioActivo(idAccesorio: number): boolean {
    return this.accesoriosSeleccionados.includes(Number(idAccesorio));
  }

  recalcularCotizacion(): void {
    if (!this.productoEditando) return;
    this.cargandoCotizacion = true;
    this.api.cotizarMueble({
      id_producto: this.productoEditando.id_producto,
      cantidad: this.cantidadPersonalizar,
      factor_tamano: this.factorTamano,
      tamano_seleccionado: this.tamanoEtiqueta,
      color_seleccionado: this.colorSeleccionado,
      requiere_instalacion: this.requiereInstalacion,
      accesorios_ids: this.accesoriosSeleccionados
    }).subscribe({
      next: (res: any) => {
        this.cargandoCotizacion = false;
        if (res.success) {
          this.cotizacionActual = res.cotizacion;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargandoCotizacion = false;
        this.cdr.detectChanges();
      }
    });
  }

  obtenerHexColor(nombre: string): string {
    const foundProd = this.coloresDelProducto.find((c) => c.nombre === nombre);
    if (foundProd) return foundProd.hex;
    const found = this.colores.find((c) => c.nombre === nombre);
    return found ? found.hex : '#c89d6c';
  }

  dimensionAjustada(baseCm: number): number {
    return Math.round((Number(baseCm) || 0) * this.factorTamano);
  }

  aceptarCotizacionYAgregar(): void {
    if (!this.puedeComprar) {
      this.mensajeError = 'Tu perfil no tiene permisos para realizar compras.';
      return;
    }
    if (!this.cotizacionActual) return;
    const itemCarrito = {
      ...this.cotizacionActual,
      imagen_url: this.imagenPersonalizadaActual(),
      accesorios_ids: [...this.accesoriosSeleccionados]
    };
    this.api.agregarAlCarrito(itemCarrito);
    this.cerrarPersonalizador();
    this.vistaActiva = 'carrito';
    this.mensajeExito = `Cotización aceptada: "${itemCarrito.producto_nombre}" agregado a tu carrito.`;
    this.cdr.detectChanges();
  }

  // ==================== CARRITO Y PAGO FICTICIO ====================

  quitarItemCarrito(index: number): void {
    this.api.quitarDelCarrito(index);
  }

  get subtotalCarrito(): number {
    return this.carrito.reduce((acc, it) => acc + Number(it.subtotal || 0), 0);
  }

  get totalInstalacionCarrito(): number {
    return this.carrito.reduce((acc, it) => acc + Number(it.costo_instalacion || 0), 0);
  }

  get totalCarrito(): number {
    return this.carrito.reduce((acc, it) => acc + Number(it.total_item || 0), 0);
  }

  abrirModalPago(): void {
    this.limpiarAvisos();
    if (!this.usuario) {
      this.mensajeError = 'Inicia sesión o regístrate como cliente para completar tu pago (tu carrito quedará guardado).';
      this.router.navigate(['/login']);
      return;
    }
    if (!this.puedeComprar) {
      this.mensajeError = 'Solo Administrador, Ventas y Clientes pueden realizar compras.';
      return;
    }
    this.mostrarModalPago = true;
  }

  llenarTarjetaDemo(): void {
    this.tarjetaTitular = this.usuario?.nombre || 'Ana Cliente';
    this.tarjetaNumero = '4532 8910 2345 4242';
    this.tarjetaExp = '08/29';
    this.tarjetaCvv = '482';
    if (!this.direccionEntrega) {
      this.direccionEntrega = 'Blvd. Campestre #410, León, Gto.';
    }
  }

  confirmarPagoFicticio(): void {
    this.limpiarAvisos();
    if (!this.puedeComprar) {
      this.mensajeError = 'Solo Administrador, Ventas y Clientes pueden realizar compras.';
      return;
    }
    if (!this.direccionEntrega.trim()) {
      this.mensajeError = 'Ingresa la dirección donde entregaremos tu mueble.';
      return;
    }
    const digitos = this.tarjetaNumero.replace(/\D/g, '');
    if (digitos.length < 12 || !this.tarjetaExp.trim() || this.tarjetaCvv.trim().length < 3) {
      this.mensajeError = 'Completa los datos ficticios de tarjeta (número de 16 dígitos, vencimiento y CVV).';
      return;
    }

    this.procesandoPago = true;
    const payload = {
      id_cliente: this.usuario.id_usuario,
      direccion_entrega: this.direccionEntrega.trim(),
      tarjeta_numero: digitos,
      items: this.carrito.map((it) => ({
        id_producto: it.id_producto,
        cantidad: it.cantidad,
        factor_tamano: it.factor_tamano,
        tamano_seleccionado: it.tamano_seleccionado,
        color_seleccionado: it.color_seleccionado,
        requiere_instalacion: it.requiere_instalacion,
        accesorios_ids: it.accesorios_ids || []
      }))
    };

    this.api.checkoutOnline(payload).subscribe({
      next: (res: any) => {
        this.procesandoPago = false;
        if (res.success) {
          this.mostrarModalPago = false;
          this.api.limpiarCarrito();
          this.tarjetaNumero = '';
          this.tarjetaExp = '';
          this.tarjetaCvv = '';
          this.vistaActiva = 'pedidos';
          this.mensajeExito = res.mensaje;
          this.cargarMisPedidos();
        } else {
          this.mensajeError = res.mensaje || 'No se pudo procesar el pago.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.procesandoPago = false;
        this.mensajeError = err.error?.mensaje || 'Error al procesar el pago.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== RASTREO EN TIEMPO REAL Y RESENAS ====================

  cargarMisPedidos(): void {
    if (!this.usuario) return;
    this.cargandoPedidos = true;
    this.api.getMisPedidos(this.usuario.id_usuario).subscribe({
      next: (res: any) => {
        this.cargandoPedidos = false;
        if (res.success) {
          this.misPedidos = res.pedidos || [];
          for (const ped of this.misPedidos) {
            for (const it of ped.items || []) {
              if (!this.resenasDraft[it.id_detalle]) {
                this.resenasDraft[it.id_detalle] = {
                  calificacion: it.calificacion_cliente || 5,
                  comentario: it.comentario_resena || ''
                };
              }
            }
          }
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargandoPedidos = false;
        this.cdr.detectChanges();
      }
    });
  }

  pasoEstatusPedido(estado: string): number {
    switch (estado) {
      case 'Pagado':
      case 'Validacion Almacen':
      case 'Esperando Insumos':
        return 1;
      case 'En Produccion':
        return 2;
      case 'Listo Envio':
        return 3;
      case 'En Ruta':
      case 'Instalando':
        return 4;
      case 'Entregado':
        return 5;
      default:
        return 1;
    }
  }

  etiquetaAmigableEstado(estado: string): string {
    switch (estado) {
      case 'Validacion Almacen': return 'Validando insumos en Almacén';
      case 'Esperando Insumos': return 'Abasteciendo materiales';
      case 'En Produccion': return 'En fabricación en Taller';
      case 'Listo Envio': return 'Terminado • Listo para envío';
      case 'En Ruta': return 'En ruta hacia tu domicilio';
      case 'Instalando': return 'Equipo de logística instalando';
      case 'Entregado': return 'Entregado';
      default: return estado;
    }
  }

  seleccionarEstrellas(idDetalle: number, estrellas: number): void {
    if (!this.resenasDraft[idDetalle]) {
      this.resenasDraft[idDetalle] = { calificacion: estrellas, comentario: '' };
    } else {
      this.resenasDraft[idDetalle].calificacion = estrellas;
    }
  }

  enviarResena(idDetalle: number): void {
    this.limpiarAvisos();
    const draft = this.resenasDraft[idDetalle];
    if (!draft) return;

    this.api.guardarResenaCliente(idDetalle, draft.calificacion, draft.comentario).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.cargarMisPedidos();
          this.cargarCatalogo();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mensajeError = err.error?.mensaje || 'No se pudo guardar tu reseña.';
        this.cdr.detectChanges();
      }
    });
  }

  enviarMensajeContacto(): void {
    this.limpiarAvisos();
    if (!this.contactoNombre.trim() || !this.contactoCorreo.trim() || !this.contactoMensaje.trim()) {
      this.mensajeError = 'Completa tu nombre, correo y mensaje para enviarlo.';
      return;
    }

    this.api.enviarMensajeContacto({
      nombre: this.contactoNombre.trim(),
      correo: this.contactoCorreo.trim(),
      mensaje: this.contactoMensaje.trim()
    }).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.contactoEnviado = true;
          this.mensajeExito = res.mensaje;
          this.contactoNombre = '';
          this.contactoCorreo = '';
          this.contactoMensaje = '';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mensajeError = err.error?.mensaje || 'No se pudo enviar el mensaje.';
        this.cdr.detectChanges();
      }
    });
  }

  limpiarAvisos(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
  }
}