import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from '../shared/sidebar/sidebar';
import { AtelierApiService } from '../services/atelier-api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, SidebarComponent],
  templateUrl: './dashboard.html'
})
export class DashboardComponent implements OnInit {
  menuAbierto: boolean = true;
  tabActiva: 'kpis' | 'muebles' | 'proveedores' | 'insumos' = 'kpis';
  usuario: any = null;
  cargando: boolean = true;

  // KPIs y reportes ejecutivos desde MySQL
  kpis: any = {
    ventas_totales: 0,
    ventas_linea: 0,
    ventas_fisico: 0,
    total_pedidos: 0,
    costo_materiales: 0,
    costo_mermas: 0,
    total_mermas: 0,
    ganancia_neta: 0,
    rentabilidad_pct: 0,
    promedio_resenas: 0,
    total_resenas: 0,
    terminados_disponibles: 0
  };
  pedidosPorEstado: any[] = [];
  topProductos: any[] = [];
  stockBajo: any[] = [];
  mermasRecientes: any[] = [];

  // Catálogos para altas directas del Administrador
  productos: any[] = [];
  colores: any[] = [];
  accesoriosCatalogo: any[] = [];
  configPersonalizacion: Record<string, any> = {};
  proveedores: any[] = [];
  materiales: any[] = [];

  // Modo de gestión de muebles: nuevo o editar personalización de existente
  modoMueble: 'nuevo' | 'existente' = 'nuevo';
  idProductoConfigEditar: number = 0;
  guardandoPersonalizacion: boolean = false;

  // Alta de Mueble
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

  // Personalización exclusiva del mueble (máx 3 colores, máx 3 accesorios + matriz de fotos)
  coloresMuebleSeleccionados: { nombre: string; hex: string }[] = [];
  accesoriosMuebleIds: number[] = [];
  combinacionesImagenes: {
    color_nombre: string;
    color_hex: string;
    accesorios_clave: string;
    etiqueta_combinacion: string;
    imagen_url: string;
    subiendo?: boolean;
  }[] = [];
  colorFiltroMatriz: string = '';

  // Crear accesorio nuevo con foto
  mostrarFormNuevoAccesorio: boolean = false;
  nuevoAccesorio = {
    nombre: '',
    descripcion: '',
    precio_extra: 450,
    imagen_url: ''
  };
  subiendoFotoAccesorioNuevo: boolean = false;
  subiendoFotoAccesorioId: number | null = null;
  guardandoAccesorio: boolean = false;

  // Receta de materiales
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

  // Alta de Proveedor
  nuevoProveedor = {
    nombre_empresa: '',
    contacto: '',
    telefono: '',
    email: '',
    categoria_insumo: 'Madera Sólida y Tablones'
  };
  guardandoProveedor: boolean = false;

  // Alta de Insumo / Producto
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
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.cargando = true;
    this.api.getDashboardAdmin().subscribe({
      next: (res: any) => {
        this.cargando = false;
        if (res.success) {
          this.kpis = res.kpis || this.kpis;
          this.pedidosPorEstado = res.pedidos_por_estado || [];
          this.topProductos = res.top_productos || [];
          this.stockBajo = res.stock_bajo || [];
          this.mermasRecientes = res.mermas_recientes || [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.mensajeError = 'No se pudo cargar el Dashboard del Administrador. Verifica que Flask esté activo.';
        this.cdr.detectChanges();
      }
    });

    this.api.getCatalogo().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.productos = res.productos || [];
          this.colores = res.colores || [];
          if (this.coloresMuebleSeleccionados.length === 0 && this.colores.length > 0 && this.modoMueble === 'nuevo') {
            this.coloresMuebleSeleccionados = this.colores.slice(0, 3).map((c: any) => ({
              nombre: c.nombre,
              hex: c.hex
            }));
            this.nuevoMueble.color_base = this.coloresMuebleSeleccionados[0]?.nombre || 'Madera Natural';
            this.regenerarMatrizCombinaciones();
          }
          if (this.productos.length > 0 && !this.idProductoConfigEditar) {
            this.idProductoConfigEditar = this.productos[0].id_producto;
          }
        }
        this.cdr.detectChanges();
      }
    });

    this.api.getConfigPersonalizacion().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.accesoriosCatalogo = res.accesorios || [];
          this.configPersonalizacion = res.config_por_producto || {};
          if (this.modoMueble === 'existente' && this.idProductoConfigEditar) {
            this.cargarPersonalizacionDeExistente();
          } else {
            this.regenerarMatrizCombinaciones();
          }
        }
        this.cdr.detectChanges();
      }
    });

    this.api.getPanelCompras().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.proveedores = res.proveedores || [];
          this.materiales = res.materiales || [];
          if (this.proveedores.length > 0 && !this.nuevoMaterial.id_proveedor) {
            this.nuevoMaterial.id_proveedor = this.proveedores[0].id_proveedor;
          }
          if (this.materiales.length > 0 && !this.materialReceta.id_material) {
            this.materialReceta.id_material = this.materiales[0].id_material;
          }
        }
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'kpis' | 'muebles' | 'proveedores' | 'insumos'): void {
    this.tabActiva = tab;
    this.limpiarAvisos();
  }

  // ==================== CALCULOS PARA BARRAS VISUALES ====================

  porcentajeSobreVentas(monto: number): number {
    const total = Number(this.kpis.ventas_totales || 0);
    if (total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((Number(monto || 0) / total) * 100)));
  }

  porcentajeTopProducto(ingresos: number): number {
    if (this.topProductos.length === 0) return 0;
    const maxIng = Math.max(...this.topProductos.map((p) => Number(p.ingresos || 0)), 1);
    return Math.min(100, Math.max(5, Math.round((Number(ingresos || 0) / maxIng) * 100)));
  }

  // ==================== CONFIGURACION 3 COLORES + 3 ACCESORIOS + MATRIZ ====================

  cambiarModoMueble(modo: 'nuevo' | 'existente'): void {
    this.modoMueble = modo;
    this.limpiarAvisos();
    if (modo === 'existente') {
      if (!this.idProductoConfigEditar && this.productos.length > 0) {
        this.idProductoConfigEditar = this.productos[0].id_producto;
      }
      this.cargarPersonalizacionDeExistente();
    } else {
      this.coloresMuebleSeleccionados = this.colores.slice(0, 3).map((c: any) => ({
        nombre: c.nombre,
        hex: c.hex
      }));
      this.accesoriosMuebleIds = [];
      this.combinacionesImagenes = [];
      this.regenerarMatrizCombinaciones();
    }
  }

  cargarPersonalizacionDeExistente(): void {
    const pid = Number(this.idProductoConfigEditar);
    if (!pid) return;
    const cfg = this.configPersonalizacion[String(pid)];

    if (cfg && cfg.colores?.length) {
      this.coloresMuebleSeleccionados = cfg.colores.slice(0, 3).map((c: any) => ({
        nombre: c.nombre,
        hex: c.hex
      }));
    } else {
      this.coloresMuebleSeleccionados = this.colores.slice(0, 3).map((c: any) => ({
        nombre: c.nombre,
        hex: c.hex
      }));
    }

    this.accesoriosMuebleIds = (cfg?.accesorios_ids || []).slice(0, 3).map(Number);

    const mapaExistentes: Record<string, string> = {};
    for (const c of (cfg?.combinaciones || [])) {
      mapaExistentes[`${c.color_nombre}||${c.accesorios_clave || ''}`] = c.imagen_url;
    }

    this.regenerarMatrizCombinaciones(mapaExistentes);
  }

  colorMuebleActivo(nombre: string): boolean {
    return this.coloresMuebleSeleccionados.some((c) => c.nombre === nombre);
  }

  toggleColorMueble(color: any): void {
    this.limpiarAvisos();
    const idx = this.coloresMuebleSeleccionados.findIndex((c) => c.nombre === color.nombre);
    if (idx >= 0) {
      if (this.coloresMuebleSeleccionados.length <= 1) {
        this.mensajeError = 'El mueble debe tener al menos 1 color disponible.';
        return;
      }
      this.coloresMuebleSeleccionados.splice(idx, 1);
    } else {
      if (this.coloresMuebleSeleccionados.length >= 3) {
        this.mensajeError = 'Solo puedes seleccionar máximo 3 colores por mueble.';
        return;
      }
      this.coloresMuebleSeleccionados.push({ nombre: color.nombre, hex: color.hex });
    }
    if (this.coloresMuebleSeleccionados.length > 0) {
      this.nuevoMueble.color_base = this.coloresMuebleSeleccionados[0].nombre;
    }
    this.regenerarMatrizCombinaciones();
  }

  accesorioMuebleActivo(idAccesorio: number): boolean {
    return this.accesoriosMuebleIds.includes(Number(idAccesorio));
  }

  toggleAccesorioMueble(idAccesorio: number): void {
    this.limpiarAvisos();
    const id = Number(idAccesorio);
    const idx = this.accesoriosMuebleIds.indexOf(id);
    if (idx >= 0) {
      this.accesoriosMuebleIds.splice(idx, 1);
    } else {
      if (this.accesoriosMuebleIds.length >= 3) {
        this.mensajeError = 'Solo puedes seleccionar máximo 3 accesorios por mueble.';
        return;
      }
      this.accesoriosMuebleIds.push(id);
    }
    this.regenerarMatrizCombinaciones();
  }

  regenerarMatrizCombinaciones(urlsPrevias?: Record<string, string>): void {
    const mapaActual: Record<string, string> = urlsPrevias ? { ...urlsPrevias } : {};
    if (!urlsPrevias) {
      for (const item of this.combinacionesImagenes) {
        if (item.imagen_url) {
          mapaActual[`${item.color_nombre}||${item.accesorios_clave}`] = item.imagen_url;
        }
      }
    }

    const accsSeleccionados = this.accesoriosCatalogo
      .filter((a) => this.accesoriosMuebleIds.includes(Number(a.id_accesorio)))
      .sort((a, b) => Number(a.id_accesorio) - Number(b.id_accesorio));

    // Genera todas las combinaciones con o sin cada accesorio (2^n: para 3 accesorios = 8 combinaciones)
    const subconjuntos: { clave: string; etiqueta: string }[] = [];
    const totalSub = 1 << accsSeleccionados.length;
    for (let mask = 0; mask < totalSub; mask++) {
      const elegidos: any[] = [];
      for (let i = 0; i < accsSeleccionados.length; i++) {
        if (mask & (1 << i)) {
          elegidos.push(accsSeleccionados[i]);
        }
      }
      subconjuntos.push({
        clave: elegidos.map((a) => Number(a.id_accesorio)).join(','),
        etiqueta: elegidos.length === 0
          ? 'Sin accesorios (Base)'
          : elegidos.map((a) => a.nombre).join(' + ')
      });
    }

    const nuevaMatriz: typeof this.combinacionesImagenes = [];
    for (const col of this.coloresMuebleSeleccionados) {
      for (const sub of subconjuntos) {
        const key = `${col.nombre}||${sub.clave}`;
        nuevaMatriz.push({
          color_nombre: col.nombre,
          color_hex: col.hex,
          accesorios_clave: sub.clave,
          etiqueta_combinacion: sub.etiqueta,
          imagen_url: mapaActual[key] || ''
        });
      }
    }

    this.combinacionesImagenes = nuevaMatriz;
    if (
      !this.colorFiltroMatriz ||
      !this.coloresMuebleSeleccionados.some((c) => c.nombre === this.colorFiltroMatriz)
    ) {
      this.colorFiltroMatriz = this.coloresMuebleSeleccionados[0]?.nombre || '';
    }
  }

  get combinacionesFiltradas(): any[] {
    if (!this.colorFiltroMatriz) return this.combinacionesImagenes;
    return this.combinacionesImagenes.filter((c) => c.color_nombre === this.colorFiltroMatriz);
  }

  get totalImagenesSubidasMatriz(): number {
    return this.combinacionesImagenes.filter((c) => !!c.imagen_url).length;
  }

  subirFotoCombinacion(event: Event, comb: any): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    comb.subiendo = true;
    this.limpiarAvisos();
    this.api.subirImagen(archivo).subscribe({
      next: (res: any) => {
        comb.subiendo = false;
        if (res.success) {
          comb.imagen_url = res.url;
          if (!this.nuevoMueble.imagen_url && comb.accesorios_clave === '') {
            this.nuevoMueble.imagen_url = res.url;
          }
          this.mensajeExito = `Foto cargada: ${comb.color_nombre} — ${comb.etiqueta_combinacion}.`;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        comb.subiendo = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo subir la foto de la combinación.';
        this.cdr.detectChanges();
      }
    });
  }

  subirFotoAccesorioExistente(event: Event, acc: any): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    this.subiendoFotoAccesorioId = acc.id_accesorio;
    this.limpiarAvisos();
    this.api.subirImagen(archivo).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.api.actualizarImagenAccesorio(acc.id_accesorio, res.url).subscribe({
            next: () => {
              this.subiendoFotoAccesorioId = null;
              acc.imagen_url = res.url;
              this.mensajeExito = `Imagen guardada para el accesorio "${acc.nombre}".`;
              this.cdr.detectChanges();
            },
            error: () => {
              this.subiendoFotoAccesorioId = null;
              this.mensajeError = 'Se subió el archivo pero no se pudo enlazar al accesorio.';
              this.cdr.detectChanges();
            }
          });
        }
      },
      error: () => {
        this.subiendoFotoAccesorioId = null;
        this.mensajeError = 'No se pudo subir la imagen del accesorio.';
        this.cdr.detectChanges();
      }
    });
  }

  subirFotoNuevoAccesorio(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    this.subiendoFotoAccesorioNuevo = true;
    this.api.subirImagen(archivo).subscribe({
      next: (res: any) => {
        this.subiendoFotoAccesorioNuevo = false;
        if (res.success) {
          this.nuevoAccesorio.imagen_url = res.url;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.subiendoFotoAccesorioNuevo = false;
        this.mensajeError = 'No se pudo subir la foto del accesorio nuevo.';
        this.cdr.detectChanges();
      }
    });
  }

  guardarNuevoAccesorio(): void {
    this.limpiarAvisos();
    if (!this.nuevoAccesorio.nombre.trim()) {
      this.mensajeError = 'Escribe el nombre del accesorio.';
      return;
    }
    this.guardandoAccesorio = true;
    this.api.crearAccesorioConImagen(this.nuevoAccesorio).subscribe({
      next: (res: any) => {
        this.guardandoAccesorio = false;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.nuevoAccesorio = { nombre: '', descripcion: '', precio_extra: 450, imagen_url: '' };
          this.mostrarFormNuevoAccesorio = false;
          this.cargarTodo();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoAccesorio = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo crear el accesorio.';
        this.cdr.detectChanges();
      }
    });
  }

  guardarPersonalizacionExistente(): void {
    this.limpiarAvisos();
    if (!this.idProductoConfigEditar) return;
    if (this.coloresMuebleSeleccionados.length === 0) {
      this.mensajeError = 'Selecciona al menos 1 color (máximo 3).';
      return;
    }

    this.guardandoPersonalizacion = true;
    this.api.guardarPersonalizacionProducto({
      id_producto: Number(this.idProductoConfigEditar),
      colores: this.coloresMuebleSeleccionados,
      accesorios_ids: this.accesoriosMuebleIds,
      combinaciones: this.combinacionesImagenes.filter((c) => !!c.imagen_url)
    }).subscribe({
      next: (res: any) => {
        this.guardandoPersonalizacion = false;
        if (res.success) {
          this.mensajeExito = res.mensaje;
          this.cargarTodo();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoPersonalizacion = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo guardar la configuración de imágenes.';
        this.cdr.detectChanges();
      }
    });
  }

  // ==================== ALTA DE MUEBLES ====================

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
          this.mensajeExito = 'Fotografía principal subida correctamente.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.subiendoFoto = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo subir la imagen.';
        this.cdr.detectChanges();
      }
    });
  }

  agregarMaterialAReceta(): void {
    this.limpiarAvisos();
    const idMat = Number(this.materialReceta.id_material);
    const cant = Number(this.materialReceta.cantidad_necesaria);
    if (!idMat || cant <= 0) {
      this.mensajeError = 'Selecciona un insumo y una cantidad mayor a 0.';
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
        instruccion_tecnica: this.materialReceta.instruccion_tecnica.trim() || 'Fabricación estándar'
      });
    }
    this.materialReceta.cantidad_necesaria = 1;
  }

  quitarMaterialReceta(index: number): void {
    this.recetaNueva.splice(index, 1);
  }

  guardarNuevoMueble(): void {
    this.limpiarAvisos();
    if (!this.nuevoMueble.nombre.trim() || Number(this.nuevoMueble.precio_venta) <= 0) {
      this.mensajeError = 'Ingresa nombre y precio válido para el mueble.';
      return;
    }
    if (this.coloresMuebleSeleccionados.length === 0) {
      this.mensajeError = 'Selecciona entre 1 y 3 colores disponibles para este mueble.';
      return;
    }
    if (this.recetaNueva.length === 0) {
      this.mensajeError = 'Agrega al menos un material en la receta de fabricación.';
      return;
    }

    const nombreGuardado = this.nuevoMueble.nombre.trim();
    const coloresEnviar = [...this.coloresMuebleSeleccionados];
    const accesoriosEnviar = [...this.accesoriosMuebleIds];
    const combinacionesEnviar = this.combinacionesImagenes.filter((c) => !!c.imagen_url);

    this.guardandoMueble = true;
    this.api.crearProductoConReceta({
      ...this.nuevoMueble,
      nombre: nombreGuardado,
      color_base: coloresEnviar[0]?.nombre || this.nuevoMueble.color_base,
      receta: this.recetaNueva
    }).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.api.guardarPersonalizacionProducto({
            id_producto: res.id_producto || null,
            nombre_producto: nombreGuardado,
            colores: coloresEnviar,
            accesorios_ids: accesoriosEnviar,
            combinaciones: combinacionesEnviar
          }).subscribe({
            next: (resPers: any) => {
              this.guardandoMueble = false;
              this.mensajeExito = `${res.mensaje} ${resPers.mensaje || ''}`;
              this.resetearFormNuevoMueble();
              this.cargarTodo();
              this.cdr.detectChanges();
            },
            error: () => {
              this.guardandoMueble = false;
              this.mensajeExito = res.mensaje + ' (Revisa la configuración de imágenes en modo Existente).';
              this.resetearFormNuevoMueble();
              this.cargarTodo();
              this.cdr.detectChanges();
            }
          });
        } else {
          this.guardandoMueble = false;
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        this.guardandoMueble = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo guardar el mueble.';
        this.cdr.detectChanges();
      }
    });
  }

  private resetearFormNuevoMueble(): void {
    this.nuevoMueble = {
      nombre: '',
      categoria: 'Sala',
      descripcion: '',
      precio_venta: 4500,
      costo_instalacion: 500,
      largo_base_cm: 120,
      ancho_base_cm: 60,
      alto_base_cm: 75,
      color_base: this.colores[0]?.nombre || 'Madera Natural',
      tiempo_estimado_horas: 10,
      requiere_instalacion: false,
      imagen_url: ''
    };
    this.recetaNueva = [];
    this.accesoriosMuebleIds = [];
    this.coloresMuebleSeleccionados = this.colores.slice(0, 3).map((c: any) => ({
      nombre: c.nombre,
      hex: c.hex
    }));
    this.combinacionesImagenes = [];
    this.regenerarMatrizCombinaciones();
  }

  // ==================== ALTA DE PROVEEDORES ====================

  guardarProveedor(): void {
    this.limpiarAvisos();
    if (!this.nuevoProveedor.nombre_empresa.trim()) {
      this.mensajeError = 'El nombre de la empresa proveedora es obligatorio.';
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
          this.cargarTodo();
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

  // ==================== ALTA DE INSUMOS / PRODUCTOS ====================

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
      this.mensajeError = 'El nombre del insumo es obligatorio.';
      return;
    }
    if (this.nuevoMaterial.viene_en_caja && Number(this.nuevoMaterial.unidades_por_caja) < 2) {
      this.mensajeError = 'Indica cuántas piezas trae cada caja (mínimo 2).';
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
          this.cargarTodo();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.guardandoMaterial = false;
        this.mensajeError = err.error?.mensaje || 'No se pudo registrar el insumo.';
        this.cdr.detectChanges();
      }
    });
  }

  limpiarAvisos(): void {
    this.mensajeExito = '';
    this.mensajeError = '';
  }
}