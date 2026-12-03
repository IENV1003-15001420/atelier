import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AtelierApiService {
  // Ruta relativa: en desarrollo la redirige proxy.conf.json hacia Flask (puerto 5001);
  // en produccion la redirige el servidor web (ver deploy/nginx.conf.example).
  private apiUrl = '/api';

  // Carrito compartido en memoria (igual que en tu proyecto de pizzeria)
  private carritoSource = new BehaviorSubject<any[]>(this.cargarCarritoGuardado());
  public carrito$ = this.carritoSource.asObservable();

  constructor(private http: HttpClient) {}

  // ==================== CARRITO DE COMPRAS ====================
  private cargarCarritoGuardado(): any[] {
    try {
      const raw = localStorage.getItem('atelier_carrito');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private guardarCarrito(items: any[]): void {
    localStorage.setItem('atelier_carrito', JSON.stringify(items));
    this.carritoSource.next(items);
  }

  obtenerCarrito(): any[] {
    return this.carritoSource.value;
  }

  agregarAlCarrito(item: any): void {
    this.guardarCarrito([...this.carritoSource.value, item]);
  }

  quitarDelCarrito(index: number): void {
    const copia = [...this.carritoSource.value];
    copia.splice(index, 1);
    this.guardarCarrito(copia);
  }

  limpiarCarrito(): void {
    this.guardarCarrito([]);
  }

  // ==================== AUTH Y USUARIOS ====================
  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, { email, password });
  }

  registroCliente(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/registro`, datos);
  }

  getRoles(): Observable<any> {
    return this.http.get(`${this.apiUrl}/roles`);
  }

  getUsuarios(): Observable<any> {
    return this.http.get(`${this.apiUrl}/usuarios`);
  }

  crearUsuario(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/usuarios`, datos);
  }

  actualizarUsuario(id: number, datos: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/usuarios/${id}`, datos);
  }

  desactivarUsuario(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/usuarios/${id}`);
  }

  // ==================== TIENDA PUBLICA Y VENTAS ====================
  subirImagen(archivo: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', archivo);
    return this.http.post(`${this.apiUrl}/upload/imagen`, formData);
  }

  getCatalogo(): Observable<any> {
    return this.http.get(`${this.apiUrl}/tienda/catalogo`);
  }

  cotizarMueble(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/tienda/cotizar`, datos);
  }

  checkoutOnline(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/tienda/checkout`, datos);
  }

  getMisPedidos(idCliente: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/tienda/mis-pedidos/${idCliente}`);
  }

  guardarResenaCliente(idDetalle: number, calificacion: number, comentario: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/tienda/resenas/${idDetalle}`, {
      calificacion_cliente: calificacion,
      comentario_resena: comentario
    });
  }

  getPanelVentas(): Observable<any> {
    return this.http.get(`${this.apiUrl}/ventas/panel`);
  }

  crearVentaFisica(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/ventas/fisico`, datos);
  }

  crearProductoConReceta(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/ventas/productos`, datos);
  }

  enviarMensajeContacto(datos: { nombre: string; correo: string; mensaje: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/tienda/contacto`, datos);
  }

  getMensajesContacto(): Observable<any> {
    return this.http.get(`${this.apiUrl}/ventas/mensajes`);
  }

  responderMensajeContacto(idMensaje: number, respuesta: string, idUsuarioResponde: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/ventas/mensajes/${idMensaje}/responder`, {
      respuesta,
      id_usuario_responde: idUsuarioResponde
    });
  }

  // ==================== ALMACEN Y COMPRAS ====================
  getPanelAlmacen(): Observable<any> {
    return this.http.get(`${this.apiUrl}/almacen/panel`);
  }

  liberarPedidoProduccion(idPedido: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/almacen/pedidos/${idPedido}/liberar`, {});
  }

  crearRequisicionCompras(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/almacen/requisiciones`, datos);
  }

  responderSolicitudExtra(idSolicitud: number, estado: 'Aceptada' | 'Rechazada', idUsuarioAlmacen: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/almacen/solicitudes-extra/${idSolicitud}`, {
      estado,
      id_usuario_almacen: idUsuarioAlmacen
    });
  }

  getPanelCompras(): Observable<any> {
    return this.http.get(`${this.apiUrl}/compras/panel`);
  }

  actualizarEstadoCompra(idCompra: number, estado: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/compras/requisiciones/${idCompra}/estado`, { estado });
  }

  crearProveedor(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/compras/proveedores`, datos);
  }

  crearMaterial(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/compras/materiales`, datos);
  }

  // ==================== PRODUCCION, LOGISTICA Y ADMIN ====================
  getPanelProduccion(): Observable<any> {
    return this.http.get(`${this.apiUrl}/produccion/panel`);
  }

  cambiarFaseProduccion(idDetalle: number, datos: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/produccion/ordenes/${idDetalle}/fase`, datos);
  }

  finalizarProducto(idDetalle: number, datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/produccion/ordenes/${idDetalle}/finalizar`, datos);
  }

  solicitarMaterialExtra(datos: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/produccion/solicitudes-extra`, datos);
  }

  getPanelLogistica(): Observable<any> {
    return this.http.get(`${this.apiUrl}/logistica/panel`);
  }

  actualizarEnvioLogistica(idEnvio: number, datos: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/logistica/envios/${idEnvio}`, datos);
  }

  getDashboardAdmin(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/dashboard`);
  }
  getEtapasProduccion() {
    return this.http.get(`${this.apiUrl}/produccion/etapas`);
  }

  registrarEtapaProduccion(data: any) {
    return this.http.post(`${this.apiUrl}/produccion/etapas`, data);
  }

  editarEtapaProduccion(idEtapa: number, data: any) {
    return this.http.put(`${this.apiUrl}/produccion/etapas/${idEtapa}`, data);
  }

  solicitarMaterialExtraConEtapa(data: any) {
    return this.http.post(`${this.apiUrl}/produccion/solicitudes-extra-etapa`, data);
  }
  getConfigPersonalizacion() {
    return this.http.get(`${this.apiUrl}/personalizacion/catalogo-config`);
  }

  guardarPersonalizacionProducto(data: any) {
    return this.http.post(`${this.apiUrl}/personalizacion/guardar`, data);
  }

  crearAccesorioConImagen(data: any) {
    return this.http.post(`${this.apiUrl}/personalizacion/accesorios`, data);
  }

  actualizarImagenAccesorio(idAccesorio: number, imagenUrl: string) {
    return this.http.put(`${this.apiUrl}/personalizacion/accesorios/${idAccesorio}/imagen`, {
      imagen_url: imagenUrl
    });
  }
}