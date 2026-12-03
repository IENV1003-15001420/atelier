import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside
      [ngClass]="abierta ? 'w-64' : 'w-20'"
      class="bg-[#fcfbfa] border-r border-gray-200 py-5 flex flex-col justify-between transition-all duration-300 whitespace-nowrap overflow-y-auto h-full shrink-0">

      <div>
        <!-- LOGO GRANDE EN ESQUINA SUPERIOR IZQUIERDA -->
        <div class="px-4 pb-5 border-b border-gray-100 mb-5 flex flex-col items-center">
          <img src="/logo_atelier.png" alt="Logo Atelier"
               [ngClass]="abierta ? 'w-44 h-auto' : 'w-14 h-auto'"
               class="object-contain transition-all duration-300">
          <span *ngIf="abierta" class="text-[10px] text-gray-400 tracking-widest mt-1">
            CARPINTERÍA DIGITAL
          </span>
        </div>

        <!-- PANEL DE CONTROL -->
        <div class="mb-5" *ngIf="esRol([1])">
          <span *ngIf="abierta" class="text-[10px] text-gray-400 px-6 mb-2 block tracking-widest">DIRECCIÓN</span>
          <a routerLink="/dashboard"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaDash="routerLinkActive"
             [routerLinkActiveOptions]="{exact: true}"
             [ngClass]="rlaDash.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Dashboard General">
            <img src="/iconos/dashboard.png" alt="Dashboard Ejecutivo"
                 [ngClass]="rlaDash.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Dashboard Ejecutivo</span>
          </a>
        </div>

        <!-- VENTAS Y CLIENTES -->
        <div class="mb-5" *ngIf="esRol([1, 3])">
          <span *ngIf="abierta" class="text-[10px] text-gray-400 px-6 mb-2 block tracking-widest">VENTAS Y CATÁLOGO</span>
          <a routerLink="/cotizaciones"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaVentas="routerLinkActive"
             [ngClass]="rlaVentas.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Departamento de Ventas">
            <img src="/iconos/pedidos.png" alt="Ventas y Mostrador"
                 [ngClass]="rlaVentas.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Ventas y Mostrador</span>
          </a>
        </div>

        <!-- ALMACEN Y COMPRAS -->
        <div class="mb-5" *ngIf="esRol([1, 2, 4])">
          <span *ngIf="abierta" class="text-[10px] text-gray-400 px-6 mb-2 block tracking-widest">SUMINISTROS</span>
          <a *ngIf="esRol([1, 2])" routerLink="/almacen"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaAlmacen="routerLinkActive"
             [ngClass]="rlaAlmacen.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Almacén">
            <img src="/iconos/catalogo.png" alt="Almacén e Insumos"
                 [ngClass]="rlaAlmacen.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Almacén e Insumos</span>
          </a>
          <a *ngIf="esRol([1, 4])" routerLink="/compras"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaCompras="routerLinkActive"
             [ngClass]="rlaCompras.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Compras">
            <img src="/iconos/compras.png" alt="Compras y Proveedores"
                 [ngClass]="rlaCompras.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Compras y Proveedores</span>
          </a>
        </div>

        <!-- PRODUCCION Y LOGISTICA -->
        <div class="mb-5" *ngIf="esRol([1, 6, 7, 8, 9])">
          <span *ngIf="abierta" class="text-[10px] text-gray-400 px-6 mb-2 block tracking-widest">OPERACIONES</span>
          <a *ngIf="esRol([1, 6, 7])" routerLink="/armado"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaProd="routerLinkActive"
             [ngClass]="rlaProd.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Producción y Mermas">
            <img src="/iconos/pintura.png" alt="Producción y Mermas"
                 [ngClass]="rlaProd.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Producción y Mermas</span>
          </a>
          <a *ngIf="esRol([1, 8, 9])" routerLink="/logistica"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaLog="routerLinkActive"
             [ngClass]="rlaLog.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Logística y Producto Terminado">
            <img src="/iconos/logistica.png" alt="Logística y Entregas"
                 [ngClass]="rlaLog.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Logística y Entregas</span>
          </a>
        </div>

        <!-- ADMINISTRACION Y TIENDA (Solo Administrador [1] y Ventas [3]) -->
        <div class="mb-5" *ngIf="esRol([1, 3])">
          <span *ngIf="abierta" class="text-[10px] text-gray-400 px-6 mb-2 block tracking-widest">SISTEMA</span>
          <a *ngIf="esRol([1])" routerLink="/usuarios"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaUsers="routerLinkActive"
             [ngClass]="rlaUsers.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Usuarios">
            <img src="/iconos/usuarios.png" alt="Gestión de Usuarios"
                 [ngClass]="rlaUsers.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Gestión de Usuarios</span>
          </a>
          <a *ngIf="esRol([1, 3])" routerLink="/ecommerce"
             routerLinkActive="bg-[#6b1d24] text-white rounded-r-full mr-4"
             #rlaTienda="routerLinkActive"
             [ngClass]="rlaTienda.isActive ? 'hover:bg-[#55161c]' : 'text-gray-700 hover:bg-gray-100'"
             class="flex items-center gap-3 px-6 py-2.5 text-sm transition-colors"
             title="Ver Tienda Pública">
            <img src="/iconos/tienda.png" alt="Ver Sitio Público"
                 [ngClass]="rlaTienda.isActive ? 'brightness-0 invert' : ''"
                 class="w-5 h-5 object-contain shrink-0 transition-all">
            <span *ngIf="abierta">Ver Sitio Público</span>
          </a>
        </div>
      </div>

      <div class="px-5 pt-4 border-t border-gray-100">
        <button (click)="cerrarSesion()"
                class="w-full py-2 px-3 rounded-lg bg-[#f8f5f4] text-[#6b1d24] text-xs font-semibold hover:bg-[#6b1d24] hover:text-white transition-colors cursor-pointer">
          <span *ngIf="abierta">Cerrar Sesión</span>
          <span *ngIf="!abierta">⎋</span>
        </button>
      </div>
    </aside>
  `
})
export class SidebarComponent {
  @Input() abierta: boolean = true;
  usuario: any = null;

  constructor(private router: Router) {
    const raw = localStorage.getItem('usuario_atelier');
    if (raw) {
      try {
        this.usuario = JSON.parse(raw);
      } catch {
        this.usuario = null;
      }
    }
  }

  esRol(roles: number[]): boolean {
    if (!this.usuario) return false;
    return roles.includes(Number(this.usuario.id_rol));
  }

  cerrarSesion(): void {
    localStorage.removeItem('usuario_atelier');
    this.router.navigate(['/login']);
  }
}