import os
import json
import uuid
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
from config import UPLOAD_FOLDER, COLORES_DISPONIBLES, MAIL_USER, numero, parsear_accesorios, calcular_insumos_item, enviar_correo_atelier


def crear_blueprint_tienda_ventas(conectar_db):
    tv_bp = Blueprint('tienda_ventas', __name__)

    def calcular_item_cotizado(cursor, item):
        id_producto = int(item.get('id_producto'))
        cantidad = max(1, int(item.get('cantidad', 1)))
        factor_tamano = max(0.5, min(3.0, numero(item.get('factor_tamano'), 1.0)))
        tamano_txt = (item.get('tamano_seleccionado') or f'Escala {int(factor_tamano * 100)}%').strip()
        color_txt = (item.get('color_seleccionado') or 'Madera Natural').strip()
        requiere_inst = bool(item.get('requiere_instalacion', False))
        acc_ids = item.get('accesorios_ids') or []

        cursor.execute("SELECT * FROM productos WHERE id_producto = %s AND activo = 1", (id_producto,))
        prod = cursor.fetchone()
        if not prod:
            return None, f'Producto #{id_producto} no encontrado.'

        accesorios_elegidos = []
        precio_accesorios_unit = 0.0
        if acc_ids:
            placeholders = ','.join(['%s'] * len(acc_ids))
            cursor.execute(f"""
                SELECT id_accesorio, nombre, descripcion, precio_extra, id_material, cantidad_material
                FROM accesorios_catalogo
                WHERE id_accesorio IN ({placeholders}) AND activo = 1
            """, [int(x) for x in acc_ids])
            for a in cursor.fetchall():
                acc_obj = {
                    'id_accesorio': a['id_accesorio'],
                    'nombre': a['nombre'],
                    'precio_extra': float(a['precio_extra']),
                    'id_material': a['id_material'],
                    'cantidad_material': float(a['cantidad_material'])
                }
                accesorios_elegidos.append(acc_obj)
                precio_accesorios_unit += float(a['precio_extra'])

        precio_base_ajustado = round(float(prod['precio_venta']) * factor_tamano, 2)
        precio_unitario = round(precio_base_ajustado + precio_accesorios_unit, 2)
        subtotal_mueble = round(precio_unitario * cantidad, 2)
        costo_inst = round(float(prod['costo_instalacion']) * cantidad, 2) if requiere_inst else 0.0
        total_item = round(subtotal_mueble + costo_inst, 2)
        insumos = calcular_insumos_item(cursor, id_producto, cantidad, factor_tamano, accesorios_elegidos)

        return {
            'id_producto': id_producto,
            'producto_nombre': prod['nombre'],
            'imagen_url': prod['imagen_url'],
            'cantidad': cantidad,
            'tamano_seleccionado': tamano_txt,
            'factor_tamano': factor_tamano,
            'color_seleccionado': color_txt,
            'accesorios': accesorios_elegidos,
            'requiere_instalacion': requiere_inst,
            'precio_base_ajustado': precio_base_ajustado,
            'precio_accesorios': round(precio_accesorios_unit * cantidad, 2),
            'subtotal': subtotal_mueble,
            'costo_instalacion': costo_inst,
            'envio': 0.0,
            'total_item': total_item,
            'insumos_estimados': insumos
        }, None

    # =====================================================================
    # SUBIDA DE FOTOGRAFIAS DE MUEBLES
    # =====================================================================
    @tv_bp.route('/api/upload/imagen', methods=['POST'])
    def subir_imagen():
        if 'file' not in request.files:
            return jsonify({'success': False, 'mensaje': 'No se recibió ningún archivo.'}), 400
        archivo = request.files['file']
        if not archivo or not archivo.filename:
            return jsonify({'success': False, 'mensaje': 'Archivo vacío.'}), 400

        ext = os.path.splitext(secure_filename(archivo.filename))[1].lower()
        if ext not in ('.jpg', '.jpeg', '.png', '.webp'):
            return jsonify({'success': False, 'mensaje': 'Solo se permiten imágenes JPG, PNG o WEBP.'}), 400

        nombre_unico = f"mueble_{uuid.uuid4().hex[:10]}{ext}"
        ruta = os.path.join(UPLOAD_FOLDER, nombre_unico)
        archivo.save(ruta)
        return jsonify({
            'success': True,
            'url': f"/uploads/{nombre_unico}",
            'filename': nombre_unico
        }), 201

    # =====================================================================
    # TIENDA PUBLICA: CATALOGO, COTIZADOR, CHECKOUT, RASTREO Y RESENAS
    # =====================================================================
    @tv_bp.route('/api/tienda/catalogo', methods=['GET'])
    def obtener_catalogo():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("SELECT * FROM productos WHERE activo = 1 ORDER BY id_producto ASC")
            productos = cursor.fetchall()

            cursor.execute("""
                SELECT r.id_producto, r.id_material, r.cantidad_necesaria, r.escala_con_tamano,
                       r.instruccion_tecnica, m.nombre AS material_nombre, m.unidad_medida
                FROM receta_proceso_producto r
                INNER JOIN materia_prima m ON r.id_material = m.id_material
                ORDER BY r.id_producto, r.orden_fase
            """)
            recetas = {}
            for r in cursor.fetchall():
                recetas.setdefault(r['id_producto'], []).append(r)

            cursor.execute("""
                SELECT id_producto, ROUND(AVG(calificacion_cliente), 1) AS promedio,
                       COUNT(calificacion_cliente) AS total_resenas
                FROM detalle_orden_produccion
                WHERE calificacion_cliente IS NOT NULL
                GROUP BY id_producto
            """)
            ratings = {x['id_producto']: x for x in cursor.fetchall()}

            for p in productos:
                p['receta'] = recetas.get(p['id_producto'], [])
                rt = ratings.get(p['id_producto'])
                p['calificacion_promedio'] = float(rt['promedio']) if rt and rt['promedio'] else 5.0
                p['total_resenas'] = int(rt['total_resenas']) if rt else 0

            cursor.execute("""
                SELECT a.*, m.nombre AS material_nombre, m.unidad_medida
                FROM accesorios_catalogo a
                LEFT JOIN materia_prima m ON a.id_material = m.id_material
                WHERE a.activo = 1
                ORDER BY a.id_accesorio ASC
            """)
            accesorios = cursor.fetchall()

            return jsonify({
                'success': True,
                'productos': productos,
                'accesorios': accesorios,
                'colores': COLORES_DISPONIBLES
            }), 200
        except Exception as e:
            print(f"[ERROR] CATALOGO: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/tienda/cotizar', methods=['POST'])
    def cotizar_mueble():
        data = request.get_json(silent=True) or {}
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cot, err = calcular_item_cotizado(cursor, data)
            if err:
                return jsonify({'success': False, 'mensaje': err}), 400
            return jsonify({'success': True, 'cotizacion': cot}), 200
        except Exception as e:
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/tienda/checkout', methods=['POST'])
    def checkout_online():
        """Procesa pago con tarjeta ficticia y manda el pedido a Ventas y Almacén."""
        data = request.get_json(silent=True) or {}
        id_cliente = data.get('id_cliente')
        items = data.get('items') or []
        tarjeta_num = ''.join(ch for ch in str(data.get('tarjeta_numero') or '') if ch.isdigit())
        direccion = (data.get('direccion_entrega') or '').strip()

        if not id_cliente:
            return jsonify({'success': False, 'mensaje': 'Inicia sesión como cliente para completar tu compra.'}), 400
        if not items:
            return jsonify({'success': False, 'mensaje': 'Tu carrito está vacío.'}), 400
        if len(tarjeta_num) < 12:
            return jsonify({'success': False, 'mensaje': 'Ingresa un número de tarjeta válido (mínimo 12 dígitos ficticios).'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            if direccion:
                cursor.execute("UPDATE usuarios SET direccion = %s WHERE id_usuario = %s", (direccion, int(id_cliente)))

            calculados = []
            subtotal_prod = 0.0
            total_inst = 0.0
            alguno_inst = False
            for it in items:
                cot, err = calcular_item_cotizado(cursor, it)
                if err:
                    return jsonify({'success': False, 'mensaje': err}), 400
                calculados.append(cot)
                subtotal_prod += cot['subtotal']
                total_inst += cot['costo_instalacion']
                if cot['requiere_instalacion']:
                    alguno_inst = True

            total_final = round(subtotal_prod + total_inst, 2)
            ultimos4 = tarjeta_num[-4:]

            cursor.execute("""
                INSERT INTO pedidos
                    (id_cliente, id_vendedor, tipo_venta, metodo_pago, tarjeta_ultimos4,
                     requiere_instalacion, costo_instalacion, envio_gratis, subtotal_productos, total, estado_pedido)
                VALUES (%s, NULL, 'En Linea', 'Tarjeta En Linea', %s, %s, %s, 1, %s, %s, 'Validacion Almacen')
            """, (int(id_cliente), ultimos4, 1 if alguno_inst else 0, round(total_inst, 2), round(subtotal_prod, 2), total_final))
            id_pedido = cursor.lastrowid

            for c in calculados:
                cursor.execute("""
                    INSERT INTO detalle_orden_produccion
                        (id_pedido, id_producto, cantidad, tamano_seleccionado, factor_tamano,
                         color_seleccionado, accesorios_json, requiere_instalacion, costo_instalacion,
                         subtotal, insumos_liberados, fase_kanban)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 0, 'Pendiente')
                """, (
                    id_pedido, c['id_producto'], c['cantidad'], c['tamano_seleccionado'],
                    c['factor_tamano'], c['color_seleccionado'],
                    json.dumps(c['accesorios'], ensure_ascii=False),
                    1 if c['requiere_instalacion'] else 0, c['costo_instalacion'], c['subtotal']
                ))

            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': f'Pago aprobado (tarjeta **** {ultimos4}). Pedido #{id_pedido} enviado a Almacén y Ventas.',
                'id_pedido': id_pedido,
                'total': total_final
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] CHECKOUT: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/tienda/mis-pedidos/<int:id_cliente>', methods=['GET'])
    def mis_pedidos_cliente(id_cliente):
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT p.*, l.estado_entrega, l.fecha_programada
                FROM pedidos p
                LEFT JOIN logistica_instalacion l ON p.id_pedido = l.id_pedido
                WHERE p.id_cliente = %s
                ORDER BY p.id_pedido DESC
            """, (id_cliente,))
            pedidos = cursor.fetchall()

            cursor.execute("""
                SELECT d.*, pr.nombre AS producto_nombre, pr.imagen_url
                FROM detalle_orden_produccion d
                INNER JOIN productos pr ON d.id_producto = pr.id_producto
                INNER JOIN pedidos p ON d.id_pedido = p.id_pedido
                WHERE p.id_cliente = %s
                ORDER BY d.id_detalle ASC
            """, (id_cliente,))
            detalles_map = {}
            for d in cursor.fetchall():
                d['accesorios'] = parsear_accesorios(d.get('accesorios_json'))
                detalles_map.setdefault(d['id_pedido'], []).append(d)

            for p in pedidos:
                p['fecha_pedido'] = str(p['fecha_pedido'])[:16] if p['fecha_pedido'] else ''
                p['fecha_programada'] = str(p['fecha_programada'])[:16] if p.get('fecha_programada') else ''
                p['items'] = detalles_map.get(p['id_pedido'], [])

            return jsonify({'success': True, 'pedidos': pedidos}), 200
        except Exception as e:
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/tienda/resenas/<int:id_detalle>', methods=['PUT'])
    def guardar_resena_cliente(id_detalle):
        data = request.get_json(silent=True) or {}
        calif = int(numero(data.get('calificacion_cliente'), 0))
        comentario = (data.get('comentario_resena') or '').strip()

        if calif < 1 or calif > 5:
            return jsonify({'success': False, 'mensaje': 'Selecciona entre 1 y 5 estrellas.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("""
                SELECT d.id_detalle, p.estado_pedido
                FROM detalle_orden_produccion d
                INNER JOIN pedidos p ON d.id_pedido = p.id_pedido
                WHERE d.id_detalle = %s
            """, (id_detalle,))
            reg = cursor.fetchone()
            if not reg:
                return jsonify({'success': False, 'mensaje': 'Detalle no encontrado.'}), 404
            if reg['estado_pedido'] != 'Entregado':
                return jsonify({'success': False, 'mensaje': 'Solo puedes calificar pedidos ya entregados.'}), 400

            cursor.execute("""
                UPDATE detalle_orden_produccion
                SET calificacion_cliente = %s, comentario_resena = %s
                WHERE id_detalle = %s
            """, (calif, comentario or None, id_detalle))
            conn.commit()
            return jsonify({'success': True, 'mensaje': '¡Gracias! Tu reseña fue registrada.'}), 200
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    # =====================================================================
    # DEPARTAMENTO DE VENTAS: PANEL, KPIs, VENTA EN FISICO Y ALTA MUEBLES
    # =====================================================================
    @tv_bp.route('/api/ventas/panel', methods=['GET'])
    def panel_ventas():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT p.*,
                       COALESCE(c.nombre, p.cliente_fisico_nombre, 'Cliente Mostrador') AS cliente_nombre,
                       COALESCE(c.telefono, p.cliente_fisico_telefono, 'Sin teléfono') AS cliente_telefono,
                       COALESCE(c.direccion, p.cliente_fisico_direccion, 'Recoge en Taller') AS cliente_direccion,
                       v.nombre AS vendedor_nombre
                FROM pedidos p
                LEFT JOIN usuarios c ON p.id_cliente = c.id_usuario
                LEFT JOIN usuarios v ON p.id_vendedor = v.id_usuario
                ORDER BY p.id_pedido DESC
            """)
            pedidos = cursor.fetchall()

            cursor.execute("""
                SELECT d.*, pr.nombre AS producto_nombre, pr.imagen_url,
                       COALESCE(c.nombre, p.cliente_fisico_nombre, 'Cliente Mostrador') AS cliente_nombre,
                       p.estado_pedido, p.tipo_venta
                FROM detalle_orden_produccion d
                INNER JOIN productos pr ON d.id_producto = pr.id_producto
                INNER JOIN pedidos p ON d.id_pedido = p.id_pedido
                LEFT JOIN usuarios c ON p.id_cliente = c.id_usuario
                ORDER BY d.id_detalle DESC
            """)
            detalles = cursor.fetchall()

            detalles_map = {}
            resenas = []
            for d in detalles:
                d['accesorios'] = parsear_accesorios(d.get('accesorios_json'))
                detalles_map.setdefault(d['id_pedido'], []).append(d)
                if d.get('calificacion_cliente') is not None:
                    resenas.append({
                        'id_detalle': d['id_detalle'],
                        'id_pedido': d['id_pedido'],
                        'cliente_nombre': d['cliente_nombre'],
                        'producto_nombre': d['producto_nombre'],
                        'calificacion_cliente': int(d['calificacion_cliente']),
                        'comentario_resena': d['comentario_resena'] or '',
                        'fecha_actualizacion': str(d['fecha_actualizacion'])[:16] if d['fecha_actualizacion'] else ''
                    })

            for p in pedidos:
                p['fecha_pedido'] = str(p['fecha_pedido'])[:16] if p['fecha_pedido'] else ''
                p['items'] = detalles_map.get(p['id_pedido'], [])

            total_vendido = round(sum(float(p['total']) for p in pedidos if p['estado_pedido'] != 'Cotizacion'), 2)
            en_linea = [p for p in pedidos if p['tipo_venta'] == 'En Linea']
            fisicos = [p for p in pedidos if p['tipo_venta'] == 'Fisico']
            entregados = [p for p in pedidos if p['estado_pedido'] == 'Entregado']
            ticket_prom = round(total_vendido / len(pedidos), 2) if pedidos else 0.0
            prom_calif = round(sum(r['calificacion_cliente'] for r in resenas) / len(resenas), 1) if resenas else 0.0

            kpis = {
                'total_vendido': total_vendido,
                'total_pedidos': len(pedidos),
                'pedidos_en_linea': len(en_linea),
                'pedidos_fisicos': len(fisicos),
                'pedidos_entregados': len(entregados),
                'ticket_promedio': ticket_prom,
                'promedio_resenas': prom_calif,
                'total_resenas': len(resenas)
            }

            return jsonify({
                'success': True,
                'pedidos': pedidos,
                'resenas': resenas,
                'kpis': kpis
            }), 200
        except Exception as e:
            print(f"[ERROR] PANEL VENTAS: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/ventas/fisico', methods=['POST'])
    def crear_venta_fisica():
        """Registra una venta presencial (mostrador) pagada en efectivo o tarjeta física."""
        data = request.get_json(silent=True) or {}
        nombre_cli = (data.get('cliente_nombre') or '').strip()
        tel_cli = (data.get('cliente_telefono') or '').strip()
        dir_cli = (data.get('cliente_direccion') or '').strip()
        email_cli = (data.get('cliente_email') or '').strip()
        metodo_pago = data.get('metodo_pago') or 'Efectivo'
        id_vendedor = data.get('id_vendedor')
        items = data.get('items') or []

        if not nombre_cli or not dir_cli:
            return jsonify({'success': False, 'mensaje': 'Ingresa nombre y dirección del cliente.'}), 400
        if metodo_pago not in ('Efectivo', 'Tarjeta Fisica'):
            return jsonify({'success': False, 'mensaje': 'Método de pago inválido para venta en físico.'}), 400
        if not items:
            return jsonify({'success': False, 'mensaje': 'Agrega al menos un mueble a la venta.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            calculados = []
            subtotal_prod = 0.0
            total_inst = 0.0
            alguno_inst = False
            for it in items:
                cot, err = calcular_item_cotizado(cursor, it)
                if err:
                    return jsonify({'success': False, 'mensaje': err}), 400
                calculados.append(cot)
                subtotal_prod += cot['subtotal']
                total_inst += cot['costo_instalacion']
                if cot['requiere_instalacion']:
                    alguno_inst = True

            total_final = round(subtotal_prod + total_inst, 2)
            cursor.execute("""
                INSERT INTO pedidos
                    (id_cliente, id_vendedor, tipo_venta, metodo_pago,
                     cliente_fisico_nombre, cliente_fisico_telefono, cliente_fisico_direccion, cliente_fisico_email,
                     requiere_instalacion, costo_instalacion, envio_gratis, subtotal_productos, total, estado_pedido)
                VALUES (NULL, %s, 'Fisico', %s, %s, %s, %s, %s, %s, %s, 1, %s, %s, 'Validacion Almacen')
            """, (
                int(id_vendedor) if id_vendedor else None,
                metodo_pago, nombre_cli, tel_cli or None, dir_cli, email_cli or None,
                1 if alguno_inst else 0, round(total_inst, 2), round(subtotal_prod, 2), total_final
            ))
            id_pedido = cursor.lastrowid

            for c in calculados:
                cursor.execute("""
                    INSERT INTO detalle_orden_produccion
                        (id_pedido, id_producto, cantidad, tamano_seleccionado, factor_tamano,
                         color_seleccionado, accesorios_json, requiere_instalacion, costo_instalacion,
                         subtotal, insumos_liberados, fase_kanban)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 0, 'Pendiente')
                """, (
                    id_pedido, c['id_producto'], c['cantidad'], c['tamano_seleccionado'],
                    c['factor_tamano'], c['color_seleccionado'],
                    json.dumps(c['accesorios'], ensure_ascii=False),
                    1 if c['requiere_instalacion'] else 0, c['costo_instalacion'], c['subtotal']
                ))

            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': f'Venta en físico #{id_pedido} registrada ({metodo_pago}) y enviada a Almacén.',
                'id_pedido': id_pedido,
                'total': total_final
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] VENTA FISICA: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/ventas/productos', methods=['POST'])
    def crear_producto_con_receta():
        """Alta de un nuevo mueble al catálogo con foto y receta escalable de materiales."""
        data = request.get_json(silent=True) or {}
        nombre = (data.get('nombre') or '').strip()
        precio = numero(data.get('precio_venta'), 0)
        receta = data.get('receta') or []

        if not nombre or precio <= 0:
            return jsonify({'success': False, 'mensaje': 'Nombre y precio de venta son obligatorios.'}), 400
        if not receta:
            return jsonify({'success': False, 'mensaje': 'Agrega al menos un material en la receta de fabricación.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                INSERT INTO productos
                    (nombre, descripcion, categoria, precio_venta, costo_instalacion,
                     largo_base_cm, ancho_base_cm, alto_base_cm, color_base,
                     tiempo_estimado_horas, requiere_instalacion, imagen_url, activo)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 1)
            """, (
                nombre,
                (data.get('descripcion') or '').strip(),
                (data.get('categoria') or 'General').strip(),
                precio,
                numero(data.get('costo_instalacion'), 500.0),
                numero(data.get('largo_base_cm'), 120.0),
                numero(data.get('ancho_base_cm'), 60.0),
                numero(data.get('alto_base_cm'), 75.0),
                (data.get('color_base') or 'Madera Natural').strip(),
                int(numero(data.get('tiempo_estimado_horas'), 10)),
                1 if data.get('requiere_instalacion') else 0,
                (data.get('imagen_url') or '/mesa-centro.jpg').strip()
            ))
            id_producto = cursor.lastrowid

            for idx, r in enumerate(receta, start=1):
                id_mat = int(r.get('id_material'))
                cant_mat = numero(r.get('cantidad_necesaria'), 1.0)
                if cant_mat <= 0:
                    continue
                cursor.execute("""
                    INSERT INTO receta_proceso_producto
                        (id_producto, id_material, cantidad_necesaria, escala_con_tamano,
                         orden_fase, id_rol_responsable, instruccion_tecnica)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, (
                    id_producto, id_mat, cant_mat,
                    1 if r.get('escala_con_tamano', True) else 0,
                    idx, int(r.get('id_rol_responsable', 6)),
                    (r.get('instruccion_tecnica') or 'Proceso de fabricación estándar').strip()
                ))

            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': f'Mueble "{nombre}" agregado al catálogo con su receta de materiales.',
                'id_producto': id_producto
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] CREAR PRODUCTO: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()
                
                # =====================================================================
    # FORMULARIO DE CONTACTO Y BANDEJA DE MENSAJES PARA VENTAS
    # =====================================================================
    @tv_bp.route('/api/tienda/contacto', methods=['POST'])
    def recibir_mensaje_contacto():
        data = request.get_json(silent=True) or {}
        nombre = (data.get('nombre') or '').strip()
        correo = (data.get('correo') or '').strip()
        mensaje = (data.get('mensaje') or '').strip()

        if not nombre or not correo or not mensaje:
            return jsonify({'success': False, 'mensaje': 'Completa tu nombre, correo y mensaje.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO mensajes_contacto (nombre, correo, mensaje, estado)
                VALUES (%s, %s, %s, 'Pendiente')
            """, (nombre, correo, mensaje))
            id_msg = cursor.lastrowid
            conn.commit()

            # 1. Correo de confirmación automática para el cliente
            cuerpo_cliente = (
                f"Hola {nombre},\n\n"
                f"Recibimos tu mensaje en Mueblería Atelier (folio #{id_msg}):\n"
                f"\"{mensaje}\"\n\n"
                f"Nuestro departamento de Ventas ya lo tiene en bandeja y te responderá muy pronto a este correo.\n\n"
                f"Saludos,\nMueblería Atelier • León, Guanajuato"
            )
            enviado_cli, detalle_cli = enviar_correo_atelier(
                correo,
                f"Recibimos tu mensaje en Mueblería Atelier (#{id_msg})",
                cuerpo_cliente
            )

            # 2. Aviso a la bandeja de la carpintería
            cuerpo_taller = (
                f"Nuevo mensaje de contacto (#{id_msg}):\n\n"
                f"Cliente: {nombre}\n"
                f"Correo: {correo}\n"
                f"Mensaje:\n{mensaje}\n\n"
                f"Puedes responderle directamente desde el Panel de Ventas en Atelier."
            )
            enviar_correo_atelier(MAIL_USER, f"Nuevo mensaje web #{id_msg} - {nombre}", cuerpo_taller)

            return jsonify({
                'success': True,
                'mensaje': (
                    '¡Mensaje enviado! Te enviamos una confirmación a tu correo y Ventas ya lo recibió.'
                    if enviado_cli
                    else '¡Mensaje guardado para Ventas! (Configura la clave de Gmail para activar el envío automático).'
                ),
                'correo_enviado': enviado_cli,
                'detalle_correo': detalle_cli
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/ventas/mensajes', methods=['GET'])
    def listar_mensajes_contacto():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("""
                SELECT m.*, u.nombre AS respondio_nombre
                FROM mensajes_contacto m
                LEFT JOIN usuarios u ON m.id_usuario_responde = u.id_usuario
                ORDER BY (m.estado = 'Pendiente') DESC, m.id_mensaje DESC
            """)
            mensajes = cursor.fetchall()
            for m in mensajes:
                m['fecha_envio'] = str(m['fecha_envio'])[:16] if m.get('fecha_envio') else ''
                m['fecha_respuesta'] = str(m['fecha_respuesta'])[:16] if m.get('fecha_respuesta') else ''
            return jsonify({'success': True, 'mensajes': mensajes}), 200
        except Exception as e:
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @tv_bp.route('/api/ventas/mensajes/<int:id_mensaje>/responder', methods=['PUT'])
    def responder_mensaje_contacto(id_mensaje):
        data = request.get_json(silent=True) or {}
        respuesta = (data.get('respuesta') or '').strip()
        id_usuario = data.get('id_usuario_responde')

        if not respuesta:
            return jsonify({'success': False, 'mensaje': 'Escribe una respuesta antes de enviar.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("SELECT * FROM mensajes_contacto WHERE id_mensaje = %s", (id_mensaje,))
            msg = cursor.fetchone()
            if not msg:
                return jsonify({'success': False, 'mensaje': 'Mensaje no encontrado.'}), 404

            cursor.execute("""
                UPDATE mensajes_contacto
                SET respuesta = %s, estado = 'Respondido',
                    id_usuario_responde = %s, fecha_respuesta = NOW()
                WHERE id_mensaje = %s
            """, (respuesta, int(id_usuario) if id_usuario else None, id_mensaje))
            conn.commit()

            cuerpo_resp = (
                f"Hola {msg['nombre']},\n\n"
                f"Gracias por escribirnos a Mueblería Atelier. En respuesta a tu mensaje:\n"
                f"\"{msg['mensaje']}\"\n\n"
                f"Nuestro equipo de Ventas te responde:\n"
                f"{respuesta}\n\n"
                f"Quedamos a tus órdenes,\nMueblería Atelier • León, Guanajuato"
            )
            enviado, detalle = enviar_correo_atelier(
                msg['correo'],
                f"Respuesta de Mueblería Atelier a tu consulta (#{id_mensaje})",
                cuerpo_resp
            )

            return jsonify({
                'success': True,
                'mensaje': (
                    f"Respuesta guardada y enviada por correo a {msg['correo']}."
                    if enviado
                    else f"Respuesta guardada en el sistema (correo no enviado: {detalle})."
                )
            }), 200
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()
            



    return tv_bp