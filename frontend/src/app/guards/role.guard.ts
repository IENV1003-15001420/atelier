import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export function rutaInicioPorRol(idRol: number): string {
  switch (Number(idRol)) {
    case 1: return '/dashboard';     // Administrador
    case 2: return '/almacen';       // Almacén
    case 3: return '/cotizaciones';  // Ventas
    case 4: return '/compras';       // Compras
    case 5: return '/ecommerce';     // Cliente
    case 6:
    case 7: return '/armado';        // Producción (Carpintero / Barnizador)
    case 8:
    case 9: return '/logistica';     // Logística / Instalador
    default: return '/ecommerce';
  }
}

export const roleGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const raw = localStorage.getItem('usuario_atelier');

  if (!raw) {
    router.navigate(['/login']);
    return false;
  }

  try {
    const usuario = JSON.parse(raw);
    const rolesPermitidos: number[] = route.data?.['roles'] || [];
    if (rolesPermitidos.length === 0 || rolesPermitidos.includes(Number(usuario.id_rol))) {
      return true;
    }
    router.navigate([rutaInicioPorRol(usuario.id_rol)]);
    return false;
  } catch {
    localStorage.removeItem('usuario_atelier');
    router.navigate(['/login']);
    return false;
  }
};