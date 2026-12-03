from flask import Blueprint, request, jsonify
from config import numero


TABLA_ACCESORIOS = 'accesorios_catalogo'

COLORES_DEFAULT = [
    {'nombre_color': 'Madera Natural', 'hex_color': '#c8a27a'},
    {'nombre_color': 'Nogal Parota', 'hex_color': '#6b4226'},
    {'nombre_color': 'Nogal Oscuro', 'hex_color': '#2b211e'}
]


def crear_blueprint_personalizacion(conectar_db):
    pers_bp = Blueprint('personalizacion', __name__)

    def asegurar_estructura(cursor, conn):
        """Agrega imagen_url a accesorios_catalogo y crea las 3 tablas de personalización."""
        cursor.execute(f"SHOW COLUMNS FROM `{TABLA_ACCESORIOS}`")
        cols_rows = cursor.fetchall()
        cols = [r.get('Field') or r.get('field') for r in cols_rows]

        if 'imagen_url' not in cols:
            cursor.execute(f"ALTER TABLE `{TABLA_ACCESORIOS}` ADD COLUMN imagen_url VARCHAR(255) NULL")
            cols.append('imagen_url')

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS producto_colores (
                id_prod_color INT AUTO_INCREMENT PRIMARY KEY,
                id_producto INT NOT NULL,
                nombre_color VARCHAR(80) NOT NULL,
                hex_color VARCHAR(20) NOT NULL DEFAULT '#6b4226',
                orden INT NOT NULL DEFAULT 1,
                UNIQUE KEY uq_prod_color (id_producto, nombre_color)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS producto_accesorios (
                id_prod_acc INT AUTO_INCREMENT PRIMARY KEY,
                id_producto INT NOT NULL,
                id_accesorio INT NOT NULL,
                UNIQUE KEY uq_prod_acc (id_producto, id_accesorio)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS producto_imagenes_combinaciones (
                id_combinacion INT AUTO_INCREMENT PRIMARY KEY,
                id_producto INT NOT NULL,
                color_nombre VARCHAR(80) NOT NULL,
                accesorios_clave VARCHAR(120) NOT NULL DEFAULT '',
                etiqueta_combinacion VARCHAR(255) NULL,
                imagen_url VARCHAR(255) NOT NULL,
                UNIQUE KEY uq_prod_comb (id_producto, color_nombre, accesorios_clave)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)
        conn.commit()

        col_id = 'id_accesorio' if 'id_accesorio' in cols else cols[0]
        col_precio = 'precio_extra' if 'precio_extra' in cols else ('precio' if 'precio' in cols else None)
        tiene_desc = 'descripcion' in cols
        return col_id, col_precio, tiene_desc

    def normalizar_clave_accesorios(clave_raw):
        """Ordena numéricamente los IDs de accesorios: '5,2' -> '2,5'."""
        if not clave_raw:
            return ''
        partes = [p.strip() for p in str(clave_raw).split(',') if p.strip().isdigit()]
        ordenados = sorted(set(int(p) for p in partes))
        return ','.join(str(i) for i in ordenados)

    @pers_bp.route('/api/personalizacion/catalogo-config', methods=['GET'])
    def obtener_configuracion_completa():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            col_id, col_precio, tiene_desc = asegurar_estructura(cursor, conn)

            expr_desc = "descripcion" if tiene_desc else "'' AS descripcion"
            expr_precio = f"`{col_precio}` AS precio_extra" if col_precio else "0 AS precio_extra"

            cursor.execute(f"""
                SELECT `{col_id}` AS id_accesorio, nombre, {expr_desc}, {expr_precio}, imagen_url
                FROM `{TABLA_ACCESORIOS}`
                ORDER BY `{col_id}` ASC
            """)
            accesorios = cursor.fetchall()
            for a in accesorios:
                a['precio_extra'] = float(a['precio_extra'] or 0)

            cursor.execute("""
                SELECT id_producto, nombre_color, hex_color, orden
                FROM producto_colores
                ORDER BY id_producto ASC, orden ASC, id_prod_color ASC
            """)
            filas_colores = cursor.fetchall()

            cursor.execute("""
                SELECT id_producto, id_accesorio
                FROM producto_accesorios
                ORDER BY id_producto ASC, id_accesorio ASC
            """)
            filas_acc = cursor.fetchall()

            cursor.execute("""
                SELECT id_combinacion, id_producto, color_nombre,
                       accesorios_clave, etiqueta_combinacion, imagen_url
                FROM producto_imagenes_combinaciones
                ORDER BY id_producto ASC, id_combinacion ASC
            """)
            filas_comb = cursor.fetchall()

            config_por_producto = {}

            def asegurar_entrada(pid):
                key = str(pid)
                if key not in config_por_producto:
                    config_por_producto[key] = {
                        'colores': [],
                        'accesorios_ids': [],
                        'combinaciones': []
                    }
                return config_por_producto[key]

            for c in filas_colores:
                asegurar_entrada(c['id_producto'])['colores'].append({
                    'nombre': c['nombre_color'],
                    'hex': c['hex_color']
                })

            for pa in filas_acc:
                asegurar_entrada(pa['id_producto'])['accesorios_ids'].append(int(pa['id_accesorio']))

            for comb in filas_comb:
                asegurar_entrada(comb['id_producto'])['combinaciones'].append({
                    'id_combinacion': comb['id_combinacion'],
                    'color_nombre': comb['color_nombre'],
                    'accesorios_clave': comb['accesorios_clave'] or '',
                    'etiqueta_combinacion': comb['etiqueta_combinacion'] or '',
                    'imagen_url': comb['imagen_url']
                })

            return jsonify({
                'success': True,
                'accesorios': accesorios,
                'colores_default': COLORES_DEFAULT,
                'config_por_producto': config_por_producto
            }), 200
        except Exception as e:
            print(f"[ERROR] CONFIG PERSONALIZACION: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @pers_bp.route('/api/personalizacion/guardar', methods=['POST'])
    def guardar_configuracion_producto():
        data = request.get_json(silent=True) or {}
        id_producto = data.get('id_producto')
        nombre_producto = (data.get('nombre_producto') or '').strip()
        colores = data.get('colores') or []
        accesorios_ids = data.get('accesorios_ids') or []
        combinaciones = data.get('combinaciones') or []

        if len(colores) == 0 or len(colores) > 3:
            return jsonify({'success': False, 'mensaje': 'Cada mueble debe tener entre 1 y 3 colores disponibles.'}), 400
        if len(accesorios_ids) > 3:
            return jsonify({'success': False, 'mensaje': 'Cada mueble puede tener máximo 3 accesorios disponibles.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            asegurar_estructura(cursor, conn)

            if not id_producto and nombre_producto:
                cursor.execute("""
                    SELECT id_producto FROM productos
                    WHERE nombre = %s
                    ORDER BY id_producto DESC LIMIT 1
                """, (nombre_producto,))
                row = cursor.fetchone()
                if row:
                    id_producto = row['id_producto']

            if not id_producto:
                return jsonify({'success': False, 'mensaje': 'No se encontró el mueble para guardar su personalización.'}), 404

            pid = int(id_producto)

            cursor.execute("DELETE FROM producto_colores WHERE id_producto = %s", (pid,))
            for idx, col in enumerate(colores[:3], start=1):
                nombre_c = (col.get('nombre') or col.get('nombre_color') or '').strip()
                hex_c = (col.get('hex') or col.get('hex_color') or '#6b4226').strip()
                if nombre_c:
                    cursor.execute("""
                        INSERT INTO producto_colores (id_producto, nombre_color, hex_color, orden)
                        VALUES (%s, %s, %s, %s)
                    """, (pid, nombre_c, hex_c, idx))

            cursor.execute("DELETE FROM producto_accesorios WHERE id_producto = %s", (pid,))
            ids_limpios = []
            for aid in accesorios_ids[:3]:
                if str(aid).isdigit():
                    aid_int = int(aid)
                    if aid_int not in ids_limpios:
                        ids_limpios.append(aid_int)
                        cursor.execute("""
                            INSERT INTO producto_accesorios (id_producto, id_accesorio)
                            VALUES (%s, %s)
                        """, (pid, aid_int))

            cursor.execute("DELETE FROM producto_imagenes_combinaciones WHERE id_producto = %s", (pid,))
            guardadas = 0
            primera_url = ''
            for comb in combinaciones:
                url = (comb.get('imagen_url') or '').strip()
                color_n = (comb.get('color_nombre') or '').strip()
                if not url or not color_n:
                    continue
                clave = normalizar_clave_accesorios(comb.get('accesorios_clave'))
                etiqueta = (comb.get('etiqueta_combinacion') or '').strip()
                cursor.execute("""
                    INSERT INTO producto_imagenes_combinaciones
                        (id_producto, color_nombre, accesorios_clave, etiqueta_combinacion, imagen_url)
                    VALUES (%s, %s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE
                        etiqueta_combinacion = VALUES(etiqueta_combinacion),
                        imagen_url = VALUES(imagen_url)
                """, (pid, color_n, clave, etiqueta, url))
                guardadas += 1
                if not primera_url:
                    primera_url = url

            if primera_url:
                cursor.execute("""
                    UPDATE productos
                    SET imagen_url = %s
                    WHERE id_producto = %s AND (imagen_url IS NULL OR imagen_url = '')
                """, (primera_url, pid))

            conn.commit()
            return jsonify({
                'success': True,
                'id_producto': pid,
                'imagenes_guardadas': guardadas,
                'mensaje': f'Personalización guardada ({len(colores)} colores, {len(ids_limpios)} accesorios y {guardadas} imagen(es) de combinación).'
            }), 200
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] GUARDAR PERSONALIZACION: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @pers_bp.route('/api/personalizacion/accesorios', methods=['POST'])
    def crear_accesorio_con_imagen():
        data = request.get_json(silent=True) or {}
        nombre = (data.get('nombre') or '').strip()
        descripcion = (data.get('descripcion') or '').strip()
        precio_extra = numero(data.get('precio_extra'), 0)
        imagen_url = (data.get('imagen_url') or '').strip()

        if not nombre or precio_extra < 0:
            return jsonify({'success': False, 'mensaje': 'Indica nombre y precio válido para el accesorio.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            _, col_precio, tiene_desc = asegurar_estructura(cursor, conn)

            if tiene_desc and col_precio:
                cursor.execute(f"""
                    INSERT INTO `{TABLA_ACCESORIOS}` (nombre, descripcion, `{col_precio}`, imagen_url)
                    VALUES (%s, %s, %s, %s)
                """, (nombre, descripcion, round(precio_extra, 2), imagen_url or None))
            elif col_precio:
                cursor.execute(f"""
                    INSERT INTO `{TABLA_ACCESORIOS}` (nombre, `{col_precio}`, imagen_url)
                    VALUES (%s, %s, %s)
                """, (nombre, round(precio_extra, 2), imagen_url or None))
            else:
                cursor.execute(f"""
                    INSERT INTO `{TABLA_ACCESORIOS}` (nombre, imagen_url)
                    VALUES (%s, %s)
                """, (nombre, imagen_url or None))

            conn.commit()
            return jsonify({
                'success': True,
                'id_accesorio': cursor.lastrowid,
                'mensaje': f'Accesorio "{nombre}" creado correctamente.'
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] CREAR ACCESORIO: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @pers_bp.route('/api/personalizacion/accesorios/<int:id_accesorio>/imagen', methods=['PUT'])
    def actualizar_imagen_accesorio(id_accesorio):
        data = request.get_json(silent=True) or {}
        imagen_url = (data.get('imagen_url') or '').strip()
        if not imagen_url:
            return jsonify({'success': False, 'mensaje': 'Debes enviar la URL de la imagen.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            col_id, _, _ = asegurar_estructura(cursor, conn)

            cursor.execute(f"""
                UPDATE `{TABLA_ACCESORIOS}` SET imagen_url = %s WHERE `{col_id}` = %s
            """, (imagen_url, id_accesorio))
            conn.commit()
            return jsonify({'success': True, 'mensaje': 'Fotografía del accesorio actualizada.'}), 200
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] IMAGEN ACCESORIO: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    return pers_bp