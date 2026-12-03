from flask import Blueprint, request, jsonify
from config import FASES_KANBAN, numero, parsear_accesorios


def crear_blueprint_produccion_logistica(conectar_db):
    pl_bp = Blueprint('produccion_logistica', __name__)

    # =====================================================================
    # DEPARTAMENTO DE PRODUCCION (ORDENES LIBERADAS, MERMAS Y MATERIAL EXTRA)
    # =====================================================================

    @pl_bp.route('/api/produccion/panel', methods=['GET'])
    def panel_produccion():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT d.*, p.estado_pedido, p.tipo_venta, p.fecha_pedido,
                       p.requiere_instalacion AS pedido_instalacion,
                       COALESCE(c.nombre, p.cliente_fisico_nombre, 'Cliente Mostrador') AS cliente_nombre,
                       pr.nombre AS producto_nombre, pr.imagen_url, pr.categoria,
                       op.nombre AS operario_nombre
                FROM detalle_orden_produccion d
                INNER JOIN pedidos p ON d.id_pedido = p.id_pedido
                INNER JOIN productos pr ON d.id_producto = pr.id_producto
                LEFT JOIN usuarios c ON p.id_cliente = c.id_usuario
                LEFT JOIN usuarios op ON d.id_operario_asignado = op.id_usuario
                WHERE d.insumos_liberados = 1
                ORDER BY (d.fase_kanban = 'Terminado') ASC, d.id_pedido DESC, d.id_detalle ASC
            """)
            ordenes = cursor.fetchall()

            cursor.execute("""
                SELECT mp.*, m.nombre AS material_nombre, m.unidad_medida,
                       u.nombre AS reporto_nombre
                FROM mermas_produccion mp
                INNER JOIN materia_prima m ON mp.id_material = m.id_material
                LEFT JOIN usuarios u ON mp.id_usuario_reporta = u.id_usuario
                ORDER BY mp.id_merma DESC
            """)
            mermas_all = cursor.fetchall()
            mermas_map = {}
            for m in mermas_all:
                m['fecha_registro'] = str(m['fecha_registro'])[:16] if m.get('fecha_registro') else ''
                mermas_map.setdefault(m['id_detalle'], []).append(m)

            for o in ordenes:
                o['fecha_pedido'] = str(o['fecha_pedido'])[:16] if o.get('fecha_pedido') else ''
                o['accesorios'] = parsear_accesorios(o.get('accesorios_json'))
                o['mermas'] = mermas_map.get(o['id_detalle'], [])

            cursor.execute("""
                SELECT id_material, nombre, unidad_medida, stock_actual, costo_unitario
                FROM materia_prima
                WHERE activo = 1
                ORDER BY nombre ASC
            """)
            materiales = cursor.fetchall()

            cursor.execute("""
                SELECT s.*, m.nombre AS material_nombre, m.unidad_medida,
                       pr.nombre AS producto_nombre
                FROM solicitudes_material_extra s
                INNER JOIN materia_prima m ON s.id_material = m.id_material
                INNER JOIN detalle_orden_produccion d ON s.id_detalle = d.id_detalle
                INNER JOIN productos pr ON d.id_producto = pr.id_producto
                ORDER BY s.id_solicitud DESC
            """)
            solicitudes_extra = cursor.fetchall()
            for s in solicitudes_extra:
                s['fecha_solicitud'] = str(s['fecha_solicitud'])[:16] if s.get('fecha_solicitud') else ''

            cursor.execute("""
                SELECT id_usuario, nombre, id_rol
                FROM usuarios
                WHERE id_rol IN (6, 7) AND activo = 1
                ORDER BY nombre ASC
            """)
            operarios = cursor.fetchall()

            return jsonify({
                'success': True,
                'ordenes': ordenes,
                'fases': FASES_KANBAN,
                'materiales': materiales,
                'solicitudes_extra': solicitudes_extra,
                'mermas': mermas_all,
                'operarios': operarios
            }), 200
        except Exception as e:
            print(f"[ERROR] PANEL PRODUCCION: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @pl_bp.route('/api/produccion/ordenes/<int:id_detalle>/fase', methods=['PUT'])
    def cambiar_fase_produccion(id_detalle):
        data = request.get_json(silent=True) or {}
        nueva_fase = data.get('fase_kanban')
        if nueva_fase not in FASES_KANBAN or nueva_fase == 'Terminado':
            return jsonify({'success': False, 'mensaje': 'Usa el botón Finalizar Producto para cerrar la producción.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("SELECT id_pedido FROM detalle_orden_produccion WHERE id_detalle = %s", (id_detalle,))
            det = cursor.fetchone()
            if not det:
                return jsonify({'success': False, 'mensaje': 'Orden de producción no encontrada.'}), 404

            cursor.execute("""
                UPDATE detalle_orden_produccion
                SET fase_kanban = %s,
                    id_operario_asignado = COALESCE(%s, id_operario_asignado),
                    horas_invertidas = %s
                WHERE id_detalle = %s
            """, (
                nueva_fase,
                int(data['id_operario_asignado']) if data.get('id_operario_asignado') else None,
                numero(data.get('horas_invertidas'), 0.0),
                id_detalle
            ))

            cursor.execute("""
                UPDATE pedidos
                SET estado_pedido = 'En Produccion'
                WHERE id_pedido = %s AND estado_pedido NOT IN ('Listo Envio', 'En Ruta', 'Instalando', 'Entregado')
            """, (det['id_pedido'],))

            conn.commit()
            return jsonify({'success': True, 'mensaje': f'Etapa actualizada a "{nueva_fase}".'}), 200
        except Exception as e:
            if conn:
                conn.rollback()
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @pl_bp.route('/api/produccion/ordenes/<int:id_detalle>/finalizar', methods=['POST'])
    def finalizar_producto(id_detalle):
        """Finaliza la producción, registra mermas, crea Producto Terminado y avisa a Logística."""
        data = request.get_json(silent=True) or {}
        mermas = data.get('mermas') or []
        horas = numero(data.get('horas_invertidas'), 0.0)
        id_usuario = data.get('id_usuario_reporta')

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT d.*, p.requiere_instalacion AS pedido_inst,
                       COALESCE(c.direccion, p.cliente_fisico_direccion, 'Recoge en Taller Central') AS direccion_entrega
                FROM detalle_orden_produccion d
                INNER JOIN pedidos p ON d.id_pedido = p.id_pedido
                LEFT JOIN usuarios c ON p.id_cliente = c.id_usuario
                WHERE d.id_detalle = %s
            """, (id_detalle,))
            det = cursor.fetchone()
            if not det:
                return jsonify({'success': False, 'mensaje': 'Orden de producción no encontrada.'}), 404

            # 1. Registrar mermas si hubo
            for m in mermas:
                id_mat = m.get('id_material')
                cant_m = numero(m.get('cantidad_merma'), 0.0)
                tipo_m = (m.get('tipo_merma') or 'Merma de taller').strip()
                motivo_m = (m.get('motivo') or 'Sin motivo especificado').strip()
                if not id_mat or cant_m <= 0:
                    continue
                cursor.execute("SELECT costo_unitario FROM materia_prima WHERE id_material = %s", (int(id_mat),))
                mat_row = cursor.fetchone()
                costo_m = round(cant_m * float(mat_row['costo_unitario']), 2) if mat_row else 0.0

                cursor.execute("""
                    INSERT INTO mermas_produccion
                        (id_detalle, id_pedido, id_material, id_usuario_reporta,
                         tipo_merma, cantidad_merma, costo_merma, motivo)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    id_detalle, det['id_pedido'], int(id_mat),
                    int(id_usuario) if id_usuario else None,
                    tipo_m, cant_m, costo_m, motivo_m
                ))

            # 2. Marcar detalle como Terminado
            cursor.execute("""
                UPDATE detalle_orden_produccion
                SET fase_kanban = 'Terminado',
                    horas_invertidas = CASE WHEN %s > 0 THEN %s ELSE horas_invertidas END
                WHERE id_detalle = %s
            """, (horas, horas, id_detalle))

            # 3. Registrar en tabla producto_terminado
            cursor.execute("SELECT id_terminado FROM producto_terminado WHERE id_detalle = %s", (id_detalle,))
            if not cursor.fetchone():
                resumen_pers = f"{det.get('tamano_seleccionado') or 'Estándar'} • {det.get('color_seleccionado') or 'Natural'}"
                cursor.execute("""
                    INSERT INTO producto_terminado
                        (id_detalle, id_pedido, id_producto, cantidad_disponible,
                         personalizacion_resumen, requiere_instalacion, direccion_entrega, estado)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, 'Disponible')
                """, (
                    id_detalle, det['id_pedido'], det['id_producto'], det['cantidad'],
                    resumen_pers, 1 if det['requiere_instalacion'] else 0, det['direccion_entrega']
                ))

            # 4. Si ya terminaron todos los muebles del pedido, pasar a Listo Envio y crear orden en Logística
            cursor.execute("""
                SELECT COUNT(*) AS pendientes
                FROM detalle_orden_produccion
                WHERE id_pedido = %s AND fase_kanban != 'Terminado'
            """, (det['id_pedido'],))
            pendientes = cursor.fetchone()['pendientes']

            if pendientes == 0:
                cursor.execute("UPDATE pedidos SET estado_pedido = 'Listo Envio' WHERE id_pedido = %s", (det['id_pedido'],))
                cursor.execute("SELECT id_envio FROM logistica_instalacion WHERE id_pedido = %s", (det['id_pedido'],))
                if not cursor.fetchone():
                    cursor.execute("""
                        INSERT INTO logistica_instalacion
                            (id_pedido, requiere_instalacion, direccion_entrega, estado_entrega)
                        VALUES (%s, %s, %s, 'Programado')
                    """, (det['id_pedido'], 1 if det['pedido_inst'] else 0, det['direccion_entrega']))

            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': 'Producto finalizado, mermas guardadas e ingresado a Producto Terminado para Logística.'
            }), 200
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] FINALIZAR PRODUCTO: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @pl_bp.route('/api/produccion/solicitudes-extra', methods=['POST'])
    def solicitar_material_extra():
        """Producción solicita material adicional a Almacén por merma."""
        data = request.get_json(silent=True) or {}
        id_detalle = data.get('id_detalle')
        id_material = data.get('id_material')
        cantidad = numero(data.get('cantidad_solicitada'), 0.0)
        motivo = (data.get('motivo') or '').strip()
        id_usuario = data.get('id_usuario_solicita') or 6

        if not id_detalle or not id_material or cantidad <= 0 or not motivo:
            return jsonify({'success': False, 'mensaje': 'Completa mueble, material, cantidad y motivo de la merma.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("SELECT id_pedido FROM detalle_orden_produccion WHERE id_detalle = %s", (int(id_detalle),))
            det = cursor.fetchone()
            if not det:
                return jsonify({'success': False, 'mensaje': 'Orden de producción no encontrada.'}), 404

            cursor.execute("""
                INSERT INTO solicitudes_material_extra
                    (id_detalle, id_pedido, id_material, id_usuario_solicita,
                     cantidad_solicitada, motivo, estado)
                VALUES (%s, %s, %s, %s, %s, %s, 'Pendiente')
            """, (int(id_detalle), det['id_pedido'], int(id_material), int(id_usuario), cantidad, motivo))
            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': 'Solicitud de material adicional enviada a Almacén.'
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

    # =====================================================================
    # DEPARTAMENTO DE LOGISTICA Y PRODUCTO TERMINADO
    # =====================================================================

    @pl_bp.route('/api/logistica/panel', methods=['GET'])
    def panel_logistica():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT pt.*, pr.nombre AS producto_nombre, pr.imagen_url,
                       p.estado_pedido, p.tipo_venta,
                       COALESCE(c.nombre, p.cliente_fisico_nombre, 'Cliente Mostrador') AS cliente_nombre,
                       COALESCE(c.telefono, p.cliente_fisico_telefono, 'Sin teléfono') AS cliente_telefono
                FROM producto_terminado pt
                INNER JOIN productos pr ON pt.id_producto = pr.id_producto
                INNER JOIN pedidos p ON pt.id_pedido = p.id_pedido
                LEFT JOIN usuarios c ON p.id_cliente = c.id_usuario
                ORDER BY (pt.estado = 'Entregado') ASC, pt.id_terminado DESC
            """)
            terminados = cursor.fetchall()
            for t in terminados:
                t['fecha_termino'] = str(t['fecha_termino'])[:16] if t.get('fecha_termino') else ''
                t['fecha_entrega'] = str(t['fecha_entrega'])[:16] if t.get('fecha_entrega') else ''

            cursor.execute("""
                SELECT l.*, p.total, p.estado_pedido, p.tipo_venta,
                       COALESCE(c.nombre, p.cliente_fisico_nombre, 'Cliente Mostrador') AS cliente_nombre,
                       COALESCE(c.telefono, p.cliente_fisico_telefono, 'Sin teléfono') AS cliente_telefono,
                       ch.nombre AS chofer_nombre,
                       inst.nombre AS instalador_nombre
                FROM logistica_instalacion l
                INNER JOIN pedidos p ON l.id_pedido = p.id_pedido
                LEFT JOIN usuarios c ON p.id_cliente = c.id_usuario
                LEFT JOIN usuarios ch ON l.id_chofer = ch.id_usuario
                LEFT JOIN usuarios inst ON l.id_instalador = inst.id_usuario
                ORDER BY (l.estado_entrega = 'Finalizado') ASC, l.id_envio DESC
            """)
            envios = cursor.fetchall()
            for e in envios:
                fecha_p = str(e['fecha_programada'])[:16] if e.get('fecha_programada') else ''
                e['fecha_programada'] = fecha_p
                e['fecha_input'] = fecha_p.replace(' ', 'T') if fecha_p else ''
                e['fecha_entrega'] = str(e['fecha_entrega'])[:16] if e.get('fecha_entrega') else ''
                e['muebles'] = [t for t in terminados if t['id_pedido'] == e['id_pedido']]

            cursor.execute("SELECT id_usuario, nombre FROM usuarios WHERE id_rol = 9 AND activo = 1 ORDER BY nombre ASC")
            choferes = cursor.fetchall()
            cursor.execute("SELECT id_usuario, nombre FROM usuarios WHERE id_rol = 8 AND activo = 1 ORDER BY nombre ASC")
            instaladores = cursor.fetchall()

            resumen = {
                'terminados_disponibles': sum(int(t['cantidad_disponible']) for t in terminados if t['estado'] == 'Disponible'),
                'en_ruta': sum(1 for e in envios if e['estado_entrega'] in ('En Ruta', 'Instalando')),
                'programados': sum(1 for e in envios if e['estado_entrega'] == 'Programado'),
                'entregados': sum(1 for e in envios if e['estado_entrega'] == 'Finalizado')
            }

            return jsonify({
                'success': True,
                'productos_terminados': terminados,
                'envios': envios,
                'choferes': choferes,
                'instaladores': instaladores,
                'resumen': resumen
            }), 200
        except Exception as e:
            print(f"[ERROR] PANEL LOGISTICA: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @pl_bp.route('/api/logistica/envios/<int:id_envio>', methods=['PUT'])
    def actualizar_envio_logistica(id_envio):
        """Actualiza estatus de envío y al entregar descuenta el mueble de producto_terminado."""
        data = request.get_json(silent=True) or {}
        estado_nuevo = data.get('estado_entrega') or 'Programado'
        if estado_nuevo not in ('Programado', 'En Ruta', 'Instalando', 'Finalizado'):
            return jsonify({'success': False, 'mensaje': 'Estado de entrega inválido.'}), 400

        fecha_prog = (data.get('fecha_programada') or '').strip().replace('T', ' ') or None
        if fecha_prog and len(fecha_prog) == 16:
            fecha_prog += ':00'

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("SELECT * FROM logistica_instalacion WHERE id_envio = %s", (id_envio,))
            envio = cursor.fetchone()
            if not envio:
                return jsonify({'success': False, 'mensaje': 'Envío no encontrado.'}), 404

            cursor.execute("""
                UPDATE logistica_instalacion
                SET id_chofer = %s,
                    id_instalador = %s,
                    fecha_programada = COALESCE(%s, fecha_programada),
                    estado_entrega = %s,
                    fecha_entrega = CASE WHEN %s = 'Finalizado' THEN NOW() ELSE fecha_entrega END
                WHERE id_envio = %s
            """, (
                int(data['id_chofer']) if data.get('id_chofer') else envio['id_chofer'],
                int(data['id_instalador']) if data.get('id_instalador') else envio['id_instalador'],
                fecha_prog,
                estado_nuevo,
                estado_nuevo,
                id_envio
            ))

            id_pedido = envio['id_pedido']
            if estado_nuevo == 'En Ruta':
                cursor.execute("UPDATE pedidos SET estado_pedido = 'En Ruta' WHERE id_pedido = %s", (id_pedido,))
                cursor.execute("UPDATE producto_terminado SET estado = 'En Ruta' WHERE id_pedido = %s", (id_pedido,))
            elif estado_nuevo == 'Instalando':
                cursor.execute("UPDATE pedidos SET estado_pedido = 'Instalando' WHERE id_pedido = %s", (id_pedido,))
                cursor.execute("UPDATE producto_terminado SET estado = 'En Ruta' WHERE id_pedido = %s", (id_pedido,))
            elif estado_nuevo == 'Finalizado':
                cursor.execute("UPDATE pedidos SET estado_pedido = 'Entregado' WHERE id_pedido = %s", (id_pedido,))
                cursor.execute("""
                    UPDATE producto_terminado
                    SET cantidad_disponible = 0,
                        estado = 'Entregado',
                        fecha_entrega = NOW()
                    WHERE id_pedido = %s
                """, (id_pedido,))

            conn.commit()
            msg = (
                f'Pedido #{id_pedido} marcado como Entregado y descontado de Producto Terminado.'
                if estado_nuevo == 'Finalizado'
                else f'Envío #{id_envio} actualizado a "{estado_nuevo}".'
            )
            return jsonify({'success': True, 'mensaje': msg}), 200
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] ACTUALIZAR LOGISTICA: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    # =====================================================================
    # DASHBOARD EJECUTIVO DEL ADMINISTRADOR (KPIS REALES)
    # =====================================================================

    @pl_bp.route('/api/admin/dashboard', methods=['GET'])
    def dashboard_admin():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)

            cursor.execute("""
                SELECT COUNT(*) AS total_pedidos,
                       COALESCE(SUM(total), 0) AS ventas_totales,
                       COALESCE(SUM(CASE WHEN tipo_venta = 'En Linea' THEN total ELSE 0 END), 0) AS ventas_linea,
                       COALESCE(SUM(CASE WHEN tipo_venta = 'Fisico' THEN total ELSE 0 END), 0) AS ventas_fisico
                FROM pedidos
                WHERE estado_pedido != 'Cotizacion'
            """)
            ventas = cursor.fetchone()

            cursor.execute("""
                SELECT COALESCE(SUM(
                    d.cantidad * r.cantidad_necesaria *
                    CASE WHEN r.escala_con_tamano = 1 THEN d.factor_tamano ELSE 1 END *
                    m.costo_unitario
                ), 0) AS costo_materiales
                FROM detalle_orden_produccion d
                INNER JOIN pedidos p ON d.id_pedido = p.id_pedido
                INNER JOIN receta_proceso_producto r ON d.id_producto = r.id_producto
                INNER JOIN materia_prima m ON r.id_material = m.id_material
                WHERE p.estado_pedido != 'Cotizacion'
            """)
            costo_mat = float(cursor.fetchone()['costo_materiales'] or 0)

            cursor.execute("""
                SELECT COUNT(*) AS total_mermas,
                       COALESCE(SUM(costo_merma), 0) AS costo_mermas
                FROM mermas_produccion
            """)
            mermas_kpi = cursor.fetchone()
            costo_mermas = float(mermas_kpi['costo_mermas'] or 0)

            ventas_tot = float(ventas['ventas_totales'] or 0)
            ganancia_neta = round(ventas_tot - costo_mat - costo_mermas, 2)
            rentabilidad_pct = round((ganancia_neta / ventas_tot) * 100, 1) if ventas_tot > 0 else 0.0

            cursor.execute("""
                SELECT estado_pedido, COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS monto
                FROM pedidos
                GROUP BY estado_pedido
            """)
            por_estado = cursor.fetchall()

            cursor.execute("""
                SELECT pr.nombre, SUM(d.cantidad) AS unidades, SUM(d.subtotal) AS ingresos
                FROM detalle_orden_produccion d
                INNER JOIN productos pr ON d.id_producto = pr.id_producto
                INNER JOIN pedidos p ON d.id_pedido = p.id_pedido
                WHERE p.estado_pedido != 'Cotizacion'
                GROUP BY pr.id_producto, pr.nombre
                ORDER BY ingresos DESC
                LIMIT 5
            """)
            top_productos = cursor.fetchall()

            cursor.execute("""
                SELECT id_material, nombre, unidad_medida, stock_actual, stock_minimo
                FROM materia_prima
                WHERE activo = 1 AND stock_actual <= stock_minimo
                ORDER BY stock_actual ASC
            """)
            stock_bajo = cursor.fetchall()

            cursor.execute("""
                SELECT mp.id_merma, mp.id_pedido, mp.tipo_merma, mp.cantidad_merma,
                       mp.costo_merma, mp.motivo, mp.fecha_registro,
                       m.nombre AS material_nombre, m.unidad_medida
                FROM mermas_produccion mp
                INNER JOIN materia_prima m ON mp.id_material = m.id_material
                ORDER BY mp.id_merma DESC
                LIMIT 8
            """)
            mermas_recientes = cursor.fetchall()
            for mr in mermas_recientes:
                mr['fecha_registro'] = str(mr['fecha_registro'])[:16] if mr.get('fecha_registro') else ''

            cursor.execute("""
                SELECT ROUND(AVG(calificacion_cliente), 1) AS promedio,
                       COUNT(calificacion_cliente) AS total
                FROM detalle_orden_produccion
                WHERE calificacion_cliente IS NOT NULL
            """)
            resenas_kpi = cursor.fetchone()

            cursor.execute("""
                SELECT COALESCE(SUM(cantidad_disponible), 0) AS disponibles
                FROM producto_terminado
                WHERE estado = 'Disponible'
            """)
            terminados_disp = int(cursor.fetchone()['disponibles'] or 0)

            return jsonify({
                'success': True,
                'kpis': {
                    'ventas_totales': round(ventas_tot, 2),
                    'ventas_linea': round(float(ventas['ventas_linea'] or 0), 2),
                    'ventas_fisico': round(float(ventas['ventas_fisico'] or 0), 2),
                    'total_pedidos': int(ventas['total_pedidos'] or 0),
                    'costo_materiales': round(costo_mat, 2),
                    'costo_mermas': round(costo_mermas, 2),
                    'total_mermas': int(mermas_kpi['total_mermas'] or 0),
                    'ganancia_neta': ganancia_neta,
                    'rentabilidad_pct': rentabilidad_pct,
                    'promedio_resenas': float(resenas_kpi['promedio']) if resenas_kpi and resenas_kpi['promedio'] else 0.0,
                    'total_resenas': int(resenas_kpi['total']) if resenas_kpi else 0,
                    'terminados_disponibles': terminados_disp
                },
                'pedidos_por_estado': por_estado,
                'top_productos': top_productos,
                'stock_bajo': stock_bajo,
                'mermas_recientes': mermas_recientes
            }), 200
        except Exception as e:
            print(f"[ERROR] DASHBOARD ADMIN: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    return pl_bp