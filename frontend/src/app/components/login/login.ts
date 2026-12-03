import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { rutaInicioPorRol } from '../../guards/role.guard';
import { AtelierApiService } from '../../services/atelier-api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html'
})
export class LoginComponent {
  modo: 'login' | 'registro' = 'login';
  email: string = '';
  password: string = '';

  regNombre: string = '';
  regEmail: string = '';
  regPassword: string = '';
  regTelefono: string = '';
  regDireccion: string = '';

  error: string = '';
  cargando: boolean = false;

  constructor(
    private api: AtelierApiService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  cambiarModo(m: 'login' | 'registro'): void {
    this.modo = m;
    this.error = '';
  }

  iniciarSesion(): void {
    this.error = '';
    if (!this.email.trim() || !this.password.trim()) {
      this.error = 'Ingresa tu correo y contraseña.';
      return;
    }

    this.cargando = true;
    this.api.login(this.email.trim(), this.password.trim()).subscribe({
      next: (res: any) => {
        this.cargando = false;
        if (res.success && res.usuario) {
          localStorage.setItem('usuario_atelier', JSON.stringify(res.usuario));
          this.router.navigate([rutaInicioPorRol(res.usuario.id_rol)]);
        } else {
          this.error = res.mensaje || 'Credenciales incorrectas.';
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.mensaje || 'No se pudo conectar con el servidor.';
        this.cdr.detectChanges();
      }
    });
  }

  registrarCliente(): void {
    this.error = '';
    if (!this.regNombre.trim() || !this.regEmail.trim() || !this.regPassword.trim()) {
      this.error = 'Nombre, correo y contraseña son obligatorios.';
      return;
    }

    this.cargando = true;
    this.api.registroCliente({
      nombre: this.regNombre.trim(),
      email: this.regEmail.trim(),
      password: this.regPassword.trim(),
      telefono: this.regTelefono.trim(),
      direccion: this.regDireccion.trim()
    }).subscribe({
      next: (res: any) => {
        this.cargando = false;
        if (res.success && res.usuario) {
          localStorage.setItem('usuario_atelier', JSON.stringify(res.usuario));
          this.router.navigate(['/ecommerce']);
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.mensaje || 'No se pudo crear la cuenta.';
        this.cdr.detectChanges();
      }
    });
  }

  accesoRapido(correo: string, pass: string): void {
    this.modo = 'login';
    this.email = correo;
    this.password = pass;
    this.iniciarSesion();
  }
}