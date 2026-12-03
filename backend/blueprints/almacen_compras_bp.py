import math
from flask import Blueprint, request, jsonify
from config import numero, parsear_accesorios, calcular_insumos_item


def crear_blueprint_almacen_compras(conectar_db):
    ac_bp = Blueprint('almacen_compras', __name__)

    def calcular_insumos_pedido(cursor, id_pedido):
        """Suma todos los insumos requeridos para todos los muebles de un pedido."""
        cursor.execute("""
            SELECT d.id_detalle, d.id_producto, d.cantidad, d.factor_tamano,
                   d.tamano_seleccionado, d.color_seleccionado, d.accesorios_json,
                   d.insumos_liberados, pr.nombre AS producto_nombre
            FROM detalle_orden_produccion d
            INNER JOIN productos pr ON d.id_producto = pr.id_producto
            WHERE d.id_pedido = %s
        """, (int(id_pedido),))
        detalles = cursor.fetchall()

        totales = {}
        for d in detalles:
            insumos_item = calcular_insumos_item(
                cursor,
                d['id_producto'],
                d['cantidad'],
                d['factor_tamano'],
                parsear_accesorios(d.get('accesorios_json'))
            )
            for ins in insumos_item:
                mid = ins['id_material']
                if mid not in totales:
                    totales[mid] = dict(ins)
                else:
                    totales[mid]['cantidad_requerida'] = round(
                        totales[mid]['cantidad_requerida'] + ins['cantidad_requerida'], 2
                    )

        lista_insumos = []
        todo_completo = True
        for ins in totales.values():
            faltante = round(max(0.0, ins['cantidad_requerida'] - ins['stock_actual']), 2)
            stock_restante = round(ins['stock_actual'] - ins['cantidad_requerida'], 2)
            stock_minimo = float(ins.get('stock_minimo', 0.0))

            ins['faltante'] = faltante
            ins['suficiente'] = faltante == 0
            ins['stock_restante'] = stock_restante
            ins['poco_material_despues'] = ins['suficiente'] and (stock_restante <= stock_minimo)

            if ins['viene_en_caja'] and ins['unidades_por_caja'] > 0 and faltante > 0:
                ins['cajas_sugeridas'] = math.ceil(faltante / ins['unidades_por_caja'])
            else:
                ins['cajas_sugeridas'] = math.ceil(faltante) if faltante > 0 else 0

            if ins['poco_material_despues']:
                reponer = max(1.0, (stock_minimo * 2) - stock_restante)
                if ins['viene_en_caja'] and ins['unidades_por_caja'] > 0:
                    ins['reabastecer_sugerido'] = max(1, math.ceil(reponer / ins['unidades_por_caja']))
                else:
                    ins['reabastecer_sugerido'] = max(1, math.ceil(reponer))
            else:
                ins['reabastecer_sugerido'] = 0

            if not ins['suficiente']:
                todo_completo = False
            lista_insumos.append(ins)

        return detalles, lista_insumos, todo_completo

    # =====================================================================
    # DEPARTAMENTO DE ALMACEN
    # =====================================================================

    @ac_bp.route('/api/almacen/panel', methods=['GET'])
    def panel_almacen():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT m.*, p.nombre_empresa AS proveedor_nombre
                FROM materia_prima m
                LEFT JOIN proveedores p ON m.id_proveedor = p.id_proveedor
                WHERE m.activo = 1
                ORDER BY (m.stock_actual <= m.stock_minimo) DESC, m.nombre ASC
            """)
            materiales = cursor.fetchall()

            cursor.execute("""
                SELECT p.id_pedido, p.tipo_venta, p.estado_pedido, p.total, p.fecha_pedido,
                       p.requiere_instalacion,
                       COALESCE(c.nombre, p.cliente_fisico_nombre, 'Cliente Mostrador') AS cliente_nombre
                FROM pedidos p
                LEFT JOIN usuarios c ON p.id_cliente = c.id_usuario
                WHERE p.estado_pedido IN ('Pagado', 'Validacion Almacen', 'Esperando Insumos')
                ORDER BY p.id_pedido ASC
            """)
            pedidos_raw = cursor.fetchall()

            pedidos_pendientes = []
            for ped in pedidos_raw:
                detalles, insumos, completo = calcular_insumos_pedido(cursor, ped['id_pedido'])
                for d in detalles:
                    d['accesorios'] = parsear_accesorios(d.get('accesorios_json'))
                ped['fecha_pedido'] = str(ped['fecha_pedido'])[:16] if ped['fecha_pedido'] else ''
                ped['items'] = detalles
                ped['insumos'] = insumos
                ped['insumos_completos'] = completo
                pedidos_pendientes.append(ped)

            cursor.execute("""
                SELECT s.*, m.nombre AS material_nombre, m.unidad_medida, m.stock_actual,
                       u.nombre AS solicitante_nombre, pr.nombre AS producto_nombre
                FROM solicitudes_material_extra s
                INNER JOIN materia_prima m ON s.id_material = m.id_material
                INNER JOIN usuarios u ON s.id_usuario_solicita = u.id_usuario
                INNER JOIN detalle_orden_produccion d ON s.id_detalle = d.id_detalle
                INNER JOIN productos pr ON d.id_producto = pr.id_producto
                ORDER BY (s.estado = 'Pendiente') DESC, s.id_solicitud DESC
            """)
            solicitudes_extra = cursor.fetchall()
            for s in solicitudes_extra:
                s['fecha_solicitud'] = str(s['fecha_solicitud'])[:16] if s.get('fecha_solicitud') else ''

            cursor.execute("""
                SELECT ci.*, m.nombre AS material_nombre, m.unidad_medida,
                       pr.nombre_empresa AS proveedor_nombre
                FROM compras_insumos ci
                INNER JOIN materia_prima m ON ci.id_material = m.id_material
                INNER JOIN proveedores pr ON ci.id_proveedor = pr.id_proveedor
                ORDER BY ci.id_compra DESC
                LIMIT 25
            """)
            requisiciones = cursor.fetchall()
            for r in requisiciones:
                r['fecha_compra'] = str(r['fecha_compra'])[:16] if r.get('fecha_compra') else ''

            cursor.execute("SELECT * FROM proveedores WHERE activo = 1 ORDER BY nombre_empresa ASC")
            proveedores = cursor.fetchall()

            return jsonify({
                'success': True,
                'materiales': materiales,
                'pedidos_pendientes': pedidos_pendientes,
                'solicitudes_extra': solicitudes_extra,
                'requisiciones': requisiciones,
                'proveedores': proveedores
            }), 200
        except Exception as e:
            print(f"[ERROR] PANEL ALMACEN: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @ac_bp.route('/api/almacen/pedidos/<int:id_pedido>/liberar', methods=['POST'])
    def liberar_a_produccion(id_pedido):
        """Valida stock completo, descuenta los insumos en BD y manda el pedido a Producción."""
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("SELECT estado_pedido FROM pedidos WHERE id_pedido = %s", (id_pedido,))
            ped = cursor.fetchone()
            if not ped:
                return jsonify({'success': False, 'mensaje': 'Pedido no encontrado.'}), 404
            if ped['estado_pedido'] not in ('Pagado', 'Validacion Almacen', 'Esperando Insumos'):
                return jsonify({'success': False, 'mensaje': 'Este pedido ya fue liberado a producción.'}), 400

            _, insumos, completo = calcular_insumos_pedido(cursor, id_pedido)
            if not completo:
                faltantes_txt = ', '.join(
                    f"{i['nombre']} (faltan {i['faltante']} {i['unidad_medida']})"
                    for i in insumos if not i['suficiente']
                )
                return jsonify({
                    'success': False,
                    'mensaje': f'No hay stock suficiente. Solicita a Compras: {faltantes_txt}'
                }), 400

            for ins in insumos:
                cursor.execute("""
                    UPDATE materia_prima
                    SET stock_actual = ROUND(stock_actual - %s, 2)
                    WHERE id_material = %s
                """, (ins['cantidad_requerida'], ins['id_material']))

            cursor.execute("""
                UPDATE detalle_orden_produccion
                SET insumos_liberados = 1
                WHERE id_pedido = %s
            """, (id_pedido,))

            cursor.execute("""
                UPDATE pedidos
                SET estado_pedido = 'En Produccion'
                WHERE id_pedido = %s
            """, (id_pedido,))

            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': f'Insumos descontados. Pedido #{id_pedido} iniciado y enviado a Producción.'
            }), 200
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] LIBERAR PRODUCCION: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @ac_bp.route('/api/almacen/requisiciones', methods=['POST'])
    def crear_requisicion_compras():
        """Almacén solicita material a Compras (en piezas/litros/metros o en cajas)."""
        data = request.get_json(silent=True) or {}
        id_material = data.get('id_material')
        id_usuario = data.get('id_usuario_solicita') or 2
        id_pedido = data.get('id_pedido')
        cantidad = numero(data.get('cantidad'), 0)
        unidad_solicitud = data.get('unidad_solicitud') or 'Unidad'
        notas = (data.get('notas') or '').strip()

        if not id_material or cantidad <= 0:
            return jsonify({'success': False, 'mensaje': 'Selecciona un material y una cantidad mayor a 0.'}), 400
        if unidad_solicitud not in ('Unidad', 'Caja'):
            unidad_solicitud = 'Unidad'

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("SELECT * FROM materia_prima WHERE id_material = %s", (int(id_material),))
            mat = cursor.fetchone()
            if not mat:
                return jsonify({'success': False, 'mensaje': 'Material no encontrado.'}), 404

            id_proveedor = data.get('id_proveedor') or mat.get('id_proveedor') or 1
            unidades_caja = float(mat.get('unidades_por_caja') or 1.0)
            if unidad_solicitud == 'Caja':
                unidades_totales = round(cantidad * unidades_caja, 2)
            else:
                unidades_totales = round(cantidad, 2)

            costo_total = round(unidades_totales * float(mat['costo_unitario']), 2)

            cursor.execute("""
                INSERT INTO compras_insumos
                    (id_pedido, id_proveedor, id_material, id_usuario_solicita,
                     cantidad, unidad_solicitud, unidades_totales, costo_total, estado, notas)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'Solicitado', %s)
            """, (
                int(id_pedido) if id_pedido else None,
                int(id_proveedor),
                int(id_material),
                int(id_usuario),
                cantidad,
                unidad_solicitud,
                unidades_totales,
                costo_total,
                notas or f"Requisición de {cantidad} {unidad_solicitud}(s) = {unidades_totales} {mat['unidad_medida']}"
            ))

            if id_pedido:
                cursor.execute("""
                    UPDATE pedidos
                    SET estado_pedido = 'Esperando Insumos'
                    WHERE id_pedido = %s AND estado_pedido IN ('Pagado', 'Validacion Almacen')
                """, (int(id_pedido),))

            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': f"Petición enviada a Compras: {cantidad} {unidad_solicitud}(s) de {mat['nombre']} ({unidades_totales} {mat['unidad_medida']})."
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] REQUISICION COMPRAS: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @ac_bp.route('/api/almacen/solicitudes-extra/<int:id_solicitud>', methods=['PUT'])
    def responder_solicitud_extra(id_solicitud):
        """Almacén acepta o rechaza material extra pedido por Producción debido a mermas."""
        data = request.get_json(silent=True) or {}
        decision = data.get('estado')
        id_usuario_almacen = data.get('id_usuario_almacen') or 2

        if decision not in ('Aceptada', 'Rechazada'):
            return jsonify({'success': False, 'mensaje': 'Estado inválido. Usa Aceptada o Rechazada.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT s.*, m.nombre AS material_nombre, m.stock_actual, m.unidad_medida
                FROM solicitudes_material_extra s
                INNER JOIN materia_prima m ON s.id_material = m.id_material
                WHERE s.id_solicitud = %s
            """, (id_solicitud,))
            sol = cursor.fetchone()
            if not sol:
                return jsonify({'success': False, 'mensaje': 'Solicitud no encontrada.'}), 404
            if sol['estado'] != 'Pendiente':
                return jsonify({'success': False, 'mensaje': 'Esta solicitud ya fue atendida.'}), 400

            if decision == 'Aceptada':
                req = float(sol['cantidad_solicitada'])
                stock = float(sol['stock_actual'])
                if stock < req:
                    return jsonify({
                        'success': False,
                        'mensaje': f"Stock insuficiente de {sol['material_nombre']} (disponible: {stock}, pedido: {req}). Solicítalo primero a Compras."
                    }), 400

                cursor.execute("""
                    UPDATE materia_prima
                    SET stock_actual = ROUND(stock_actual - %s, 2)
                    WHERE id_material = %s
                """, (req, sol['id_material']))

            cursor.execute("""
                UPDATE solicitudes_material_extra
                SET estado = %s, id_usuario_almacen = %s, fecha_respuesta = NOW()
                WHERE id_solicitud = %s
            """, (decision, int(id_usuario_almacen), id_solicitud))

            conn.commit()
            msg = (
                f"Solicitud #{id_solicitud} aceptada y descontada del inventario."
                if decision == 'Aceptada'
                else f"Solicitud #{id_solicitud} rechazada."
            )
            return jsonify({'success': True, 'mensaje': msg}), 200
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
    # DEPARTAMENTO DE COMPRAS: REQUISICIONES, PROVEEDORES Y MATERIALES
    # =====================================================================

    @ac_bp.route('/api/compras/panel', methods=['GET'])
    def panel_compras():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT ci.*, m.nombre AS material_nombre, m.unidad_medida,
                       m.viene_en_caja, m.unidades_por_caja, m.stock_actual,
                       pr.nombre_empresa AS proveedor_nombre,
                       u.nombre AS solicitante_nombre
                FROM compras_insumos ci
                INNER JOIN materia_prima m ON ci.id_material = m.id_material
                INNER JOIN proveedores pr ON ci.id_proveedor = pr.id_proveedor
                INNER JOIN usuarios u ON ci.id_usuario_solicita = u.id_usuario
                ORDER BY (ci.estado = 'Solicitado') DESC, ci.id_compra DESC
            """)
            requisiciones = cursor.fetchall()
            for r in requisiciones:
                r['fecha_compra'] = str(r['fecha_compra'])[:16] if r.get('fecha_compra') else ''

            cursor.execute("SELECT * FROM proveedores WHERE activo = 1 ORDER BY id_proveedor DESC")
            proveedores = cursor.fetchall()

            cursor.execute("""
                SELECT m.*, p.nombre_empresa AS proveedor_nombre
                FROM materia_prima m
                LEFT JOIN proveedores p ON m.id_proveedor = p.id_proveedor
                WHERE m.activo = 1
                ORDER BY m.id_material DESC
            """)
            materiales = cursor.fetchall()

            resumen = {
                'pendientes': sum(1 for r in requisiciones if r['estado'] in ('Solicitado', 'Aprobado')),
                'surtidas': sum(1 for r in requisiciones if r['estado'] == 'Surtida'),
                'gasto_total': round(sum(float(r['costo_total']) for r in requisiciones if r['estado'] == 'Surtida'), 2),
                'total_proveedores': len(proveedores),
                'total_insumos': len(materiales)
            }

            return jsonify({
                'success': True,
                'requisiciones': requisiciones,
                'proveedores': proveedores,
                'materiales': materiales,
                'resumen': resumen
            }), 200
        except Exception as e:
            print(f"[ERROR] PANEL COMPRAS: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @ac_bp.route('/api/compras/requisiciones/<int:id_compra>/estado', methods=['PUT'])
    def actualizar_estado_compra(id_compra):
        """Al cambiar a Surtida, sube automáticamente el stock en materia_prima (incluyendo cajas)."""
        data = request.get_json(silent=True) or {}
        nuevo_estado = data.get('estado')
        if nuevo_estado not in ('Solicitado', 'Aprobado', 'Surtida', 'Cancelado'):
            return jsonify({'success': False, 'mensaje': 'Estado inválido.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT ci.*, m.nombre AS material_nombre, m.unidad_medida
                FROM compras_insumos ci
                INNER JOIN materia_prima m ON ci.id_material = m.id_material
                WHERE ci.id_compra = %s
            """, (id_compra,))
            comp = cursor.fetchone()
            if not comp:
                return jsonify({'success': False, 'mensaje': 'Requisición no encontrada.'}), 404
            if comp['estado'] == 'Surtida':
                return jsonify({'success': False, 'mensaje': 'Esta compra ya fue marcada como Surtida anteriormente.'}), 400

            cursor.execute(
                "UPDATE compras_insumos SET estado = %s WHERE id_compra = %s",
                (nuevo_estado, id_compra)
            )

            extra_msg = ''
            if nuevo_estado == 'Surtida':
                sumar = float(comp['unidades_totales'] or comp['cantidad'])
                cursor.execute("""
                    UPDATE materia_prima
                    SET stock_actual = ROUND(stock_actual + %s, 2)
                    WHERE id_material = %s
                """, (sumar, comp['id_material']))
                extra_msg = f" Se sumaron +{sumar} {comp['unidad_medida']} de {comp['material_nombre']} al almacén."

                if comp.get('id_pedido'):
                    _, _, completo = calcular_insumos_pedido(cursor, comp['id_pedido'])
                    if completo:
                        cursor.execute("""
                            UPDATE pedidos
                            SET estado_pedido = 'Validacion Almacen'
                            WHERE id_pedido = %s AND estado_pedido = 'Esperando Insumos'
                        """, (comp['id_pedido'],))

            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': f"Compra #{id_compra} actualizada a {nuevo_estado}.{extra_msg}"
            }), 200
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] ACTUALIZAR COMPRA: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @ac_bp.route('/api/compras/proveedores', methods=['POST'])
    def crear_proveedor():
        data = request.get_json(silent=True) or {}
        nombre = (data.get('nombre_empresa') or '').strip()
        if not nombre:
            return jsonify({'success': False, 'mensaje': 'El nombre de la empresa es obligatorio.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO proveedores (nombre_empresa, contacto, telefono, email, categoria_insumo, activo)
                VALUES (%s, %s, %s, %s, %s, 1)
            """, (
                nombre,
                (data.get('contacto') or '').strip() or None,
                (data.get('telefono') or '').strip() or None,
                (data.get('email') or '').strip() or None,
                (data.get('categoria_insumo') or 'General').strip()
            ))
            conn.commit()
            return jsonify({'success': True, 'mensaje': f'Proveedor "{nombre}" registrado correctamente.'}), 201
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @ac_bp.route('/api/compras/materiales', methods=['POST'])
    def crear_material():
        """Alta de insumo/materia prima con soporte para piezas por caja."""
        data = request.get_json(silent=True) or {}
        nombre = (data.get('nombre') or '').strip()
        unidad = (data.get('unidad_medida') or 'Piezas').strip()
        viene_caja = 1 if data.get('viene_en_caja') else 0
        unidades_caja = max(1.0, numero(data.get('unidades_por_caja'), 1.0)) if viene_caja else 1.0
        stock_actual = max(0.0, numero(data.get('stock_actual'), 0.0))
        stock_minimo = max(0.0, numero(data.get('stock_minimo'), 5.0))
        costo_unit = max(0.01, numero(data.get('costo_unitario'), 1.0))
        id_prov = data.get('id_proveedor')

        if not nombre:
            return jsonify({'success': False, 'mensaje': 'El nombre del insumo es obligatorio.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO materia_prima
                    (nombre, unidad_medida, viene_en_caja, unidades_por_caja,
                     stock_actual, stock_minimo, costo_unitario, id_proveedor, activo)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 1)
            """, (
                nombre, unidad, viene_caja, unidades_caja,
                stock_actual, stock_minimo, costo_unit,
                int(id_prov) if id_prov else None
            ))
            conn.commit()
            return jsonify({'success': True, 'mensaje': f'Insumo "{nombre}" dado de alta correctamente.'}), 201
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    return ac_bp