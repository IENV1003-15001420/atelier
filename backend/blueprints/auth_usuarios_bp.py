from flask import Blueprint, request, jsonify


def crear_blueprint_auth_usuarios(conectar_db):
    auth_bp = Blueprint('auth_usuarios', __name__)

    @auth_bp.route('/api/login', methods=['POST'])
    def login():
        data = request.get_json(silent=True) or {}
        email = (data.get('email') or '').strip()
        password = (data.get('password') or '').strip()

        if not email or not password:
            return jsonify({'success': False, 'mensaje': 'Ingresa correo y contraseña.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("""
                SELECT u.id_usuario, u.nombre, u.email, u.telefono, u.direccion,
                       u.id_rol, r.nombre_rol
                FROM usuarios u
                INNER JOIN roles r ON u.id_rol = r.id_rol
                WHERE u.email = %s AND u.password_hash = %s AND u.activo = 1
            """, (email, password))
            usuario = cursor.fetchone()
            if not usuario:
                return jsonify({'success': False, 'mensaje': 'Correo o contraseña incorrectos.'}), 401

            return jsonify({'success': True, 'usuario': usuario}), 200
        except Exception as e:
            print(f"[ERROR] LOGIN: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @auth_bp.route('/api/registro', methods=['POST'])
    def registro_cliente():
        """Permite a cualquier cliente registrarse desde la página pública de Atelier."""
        data = request.get_json(silent=True) or {}
        nombre = (data.get('nombre') or '').strip()
        email = (data.get('email') or '').strip()
        password = (data.get('password') or '').strip()
        telefono = (data.get('telefono') or '').strip()
        direccion = (data.get('direccion') or '').strip()

        if not nombre or not email or not password:
            return jsonify({'success': False, 'mensaje': 'Nombre, correo y contraseña son obligatorios.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("SELECT id_usuario FROM usuarios WHERE email = %s", (email,))
            if cursor.fetchone():
                return jsonify({'success': False, 'mensaje': 'Ese correo ya está registrado.'}), 400

            cursor.execute("""
                INSERT INTO usuarios (nombre, email, password_hash, telefono, direccion, id_rol, activo)
                VALUES (%s, %s, %s, %s, %s, 5, 1)
            """, (nombre, email, password, telefono or None, direccion or None))
            nuevo_id = cursor.lastrowid
            conn.commit()

            usuario = {
                'id_usuario': nuevo_id,
                'nombre': nombre,
                'email': email,
                'telefono': telefono,
                'direccion': direccion,
                'id_rol': 5,
                'nombre_rol': 'Cliente'
            }
            return jsonify({'success': True, 'mensaje': 'Cuenta creada correctamente.', 'usuario': usuario}), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] REGISTRO: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @auth_bp.route('/api/roles', methods=['GET'])
    def listar_roles():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("SELECT id_rol, nombre_rol, descripcion FROM roles ORDER BY id_rol ASC")
            return jsonify({'success': True, 'roles': cursor.fetchall()}), 200
        except Exception as e:
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @auth_bp.route('/api/usuarios', methods=['GET'])
    def listar_usuarios():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("""
                SELECT u.id_usuario, u.nombre, u.email, u.telefono, u.direccion,
                       u.id_rol, u.activo, u.fecha_registro, r.nombre_rol
                FROM usuarios u
                INNER JOIN roles r ON u.id_rol = r.id_rol
                ORDER BY u.id_usuario DESC
            """)
            return jsonify({'success': True, 'usuarios': cursor.fetchall()}), 200
        except Exception as e:
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @auth_bp.route('/api/usuarios', methods=['POST'])
    def crear_usuario():
        data = request.get_json(silent=True) or {}
        nombre = (data.get('nombre') or '').strip()
        email = (data.get('email') or '').strip()
        password = (data.get('password') or '123456').strip()
        id_rol = data.get('id_rol')

        if not nombre or not email or not id_rol:
            return jsonify({'success': False, 'mensaje': 'Nombre, correo y rol son obligatorios.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("SELECT id_usuario FROM usuarios WHERE email = %s", (email,))
            if cursor.fetchone():
                return jsonify({'success': False, 'mensaje': 'Ya existe un usuario con ese correo.'}), 400

            cursor.execute("""
                INSERT INTO usuarios (nombre, email, password_hash, telefono, direccion, id_rol, activo)
                VALUES (%s, %s, %s, %s, %s, %s, 1)
            """, (
                nombre, email, password,
                (data.get('telefono') or '').strip() or None,
                (data.get('direccion') or '').strip() or None,
                int(id_rol)
            ))
            conn.commit()
            return jsonify({'success': True, 'mensaje': 'Usuario creado correctamente.'}), 201
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @auth_bp.route('/api/usuarios/<int:id_usuario>', methods=['PUT'])
    def actualizar_usuario(id_usuario):
        data = request.get_json(silent=True) or {}
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("""
                UPDATE usuarios
                SET nombre = %s, email = %s, telefono = %s, direccion = %s, id_rol = %s, activo = %s
                WHERE id_usuario = %s
            """, (
                (data.get('nombre') or '').strip(),
                (data.get('email') or '').strip(),
                (data.get('telefono') or '').strip() or None,
                (data.get('direccion') or '').strip() or None,
                int(data.get('id_rol', 5)),
                int(data.get('activo', 1)),
                id_usuario
            ))
            if data.get('password'):
                cursor.execute(
                    "UPDATE usuarios SET password_hash = %s WHERE id_usuario = %s",
                    (data['password'].strip(), id_usuario)
                )
            conn.commit()
            return jsonify({'success': True, 'mensaje': 'Usuario actualizado correctamente.'}), 200
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @auth_bp.route('/api/usuarios/<int:id_usuario>', methods=['DELETE'])
    def desactivar_usuario(id_usuario):
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor()
            cursor.execute("UPDATE usuarios SET activo = 0 WHERE id_usuario = %s", (id_usuario,))
            conn.commit()
            return jsonify({'success': True, 'mensaje': 'Usuario desactivado.'}), 200
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    return auth_bp