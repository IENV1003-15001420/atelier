from flask import Blueprint, request, jsonify
from config import numero


ETAPAS_VALIDAS = ('Corte y Armado', 'Barnizado y Secado', 'Control Calidad')
ORDEN_ETAPAS = {
    'Corte y Armado': 1,
    'Barnizado y Secado': 2,
    'Control Calidad': 3
}


def crear_blueprint_etapas_produccion(conectar_db):
    etapas_bp = Blueprint('etapas_produccion', __name__)

    def asegurar_estructura(cursor, conn):
        """Crea la tabla produccion_etapas y la columna etapa_proceso si aún no existen."""
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS produccion_etapas (
                id_etapa INT AUTO_INCREMENT PRIMARY KEY,
                id_detalle INT NOT NULL,
                etapa VARCHAR(80) NOT NULL,
                id_operario INT NULL,
                horas DECIMAL(6,2) NOT NULL DEFAULT 0.00,
                fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY uq_detalle_etapa (id_detalle, etapa)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        """)

        cursor.execute("SHOW COLUMNS FROM solicitudes_material_extra LIKE 'etapa_proceso'")
        if not cursor.fetchone():
            cursor.execute("""
                ALTER TABLE solicitudes_material_extra
                ADD COLUMN etapa_proceso VARCHAR(80) NULL AFTER motivo
            """)
        conn.commit()

    def recalcular_horas_detalle(cursor, id_detalle):
        """Suma las horas de todas las etapas registradas para un mueble y actualiza detalle_orden_produccion."""
        cursor.execute("""
            SELECT COALESCE(SUM(horas), 0) AS total_horas
            FROM produccion_etapas
            WHERE id_detalle = %s
        """, (int(id_detalle),))
        row = cursor.fetchone()
        total = round(float(row['total_horas'] or 0), 2)

        cursor.execute("""
            UPDATE detalle_orden_produccion
            SET horas_invertidas = %s
            WHERE id_detalle = %s
        """, (total, int(id_detalle)))
        return total

    def sincronizar_estado_cliente(cursor, id_detalle, id_operario=None):
        """Actualiza fase_kanban con la etapa más avanzada y asegura que el pedido siga en En Produccion."""
        cursor.execute("""
            SELECT id_pedido, fase_kanban
            FROM detalle_orden_produccion
            WHERE id_detalle = %s
        """, (int(id_detalle),))
        det = cursor.fetchone()
        if not det:
            return None

        cursor.execute("""
            SELECT etapa FROM produccion_etapas
            WHERE id_detalle = %s
        """, (int(id_detalle),))
        filas = cursor.fetchall()

        fase_actual = det['fase_kanban']
        if filas and fase_actual != 'Terminado':
            etapa_max = max(filas, key=lambda r: ORDEN_ETAPAS.get(r['etapa'], 0))['etapa']
            fase_actual = etapa_max
            if id_operario is not None:
                cursor.execute("""
                    UPDATE detalle_orden_produccion
                    SET fase_kanban = %s, id_operario_asignado = %s
                    WHERE id_detalle = %s
                """, (fase_actual, int(id_operario) if id_operario else None, int(id_detalle)))
            else:
                cursor.execute("""
                    UPDATE detalle_orden_produccion
                    SET fase_kanban = %s
                    WHERE id_detalle = %s
                """, (fase_actual, int(id_detalle)))

        cursor.execute("""
            UPDATE pedidos
            SET estado_pedido = 'En Produccion'
            WHERE id_pedido = %s
              AND estado_pedido IN ('Pagado', 'Validacion Almacen', 'Esperando Insumos')
        """, (int(det['id_pedido']),))

        return fase_actual

    @etapas_bp.route('/api/produccion/etapas', methods=['GET'])
    def listar_etapas_y_mermas_proceso():
        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            asegurar_estructura(cursor, conn)

            cursor.execute("""
                SELECT e.id_etapa, e.id_detalle, e.etapa, e.id_operario, e.horas, e.fecha_registro,
                       COALESCE(u.nombre, 'Sin asignar') AS operario_nombre
                FROM produccion_etapas e
                LEFT JOIN usuarios u ON e.id_operario = u.id_usuario
                ORDER BY e.id_etapa ASC
            """)
            etapas = cursor.fetchall()
            for e in etapas:
                e['horas'] = float(e['horas'] or 0)
                e['fecha_registro'] = str(e['fecha_registro'])[:16] if e.get('fecha_registro') else ''

            cursor.execute("""
                SELECT s.id_solicitud, s.id_pedido, s.id_detalle, s.id_material,
                       s.cantidad_solicitada, s.motivo, s.etapa_proceso, s.estado, s.fecha_solicitud,
                       m.nombre AS material_nombre, m.unidad_medida
                FROM solicitudes_material_extra s
                INNER JOIN materia_prima m ON s.id_material = m.id_material
                ORDER BY s.id_solicitud ASC
            """)
            solicitudes = cursor.fetchall()
            for s in solicitudes:
                s['cantidad_solicitada'] = float(s['cantidad_solicitada'] or 0)
                s['fecha_solicitud'] = str(s['fecha_solicitud'])[:16] if s.get('fecha_solicitud') else ''

            return jsonify({
                'success': True,
                'etapas': etapas,
                'solicitudes_extra': solicitudes
            }), 200
        except Exception as e:
            print(f"[ERROR] LISTAR ETAPAS: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @etapas_bp.route('/api/produccion/etapas', methods=['POST'])
    def guardar_nueva_etapa():
        data = request.get_json(silent=True) or {}
        id_detalle = data.get('id_detalle')
        etapa = (data.get('etapa') or '').strip()
        id_operario = data.get('id_operario')
        horas = numero(data.get('horas'), 0)

        if not id_detalle or etapa not in ETAPAS_VALIDAS:
            return jsonify({'success': False, 'mensaje': 'Selecciona una etapa válida.'}), 400
        if horas <= 0:
            return jsonify({'success': False, 'mensaje': 'Las horas trabajadas deben ser mayores a 0.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            asegurar_estructura(cursor, conn)

            cursor.execute("""
                SELECT id_etapa FROM produccion_etapas
                WHERE id_detalle = %s AND etapa = %s
            """, (int(id_detalle), etapa))
            if cursor.fetchone():
                return jsonify({
                    'success': False,
                    'mensaje': f'La etapa "{etapa}" ya fue guardada. Usa su botón Editar para modificarla.'
                }), 400

            cursor.execute("""
                INSERT INTO produccion_etapas (id_detalle, etapa, id_operario, horas)
                VALUES (%s, %s, %s, %s)
            """, (
                int(id_detalle),
                etapa,
                int(id_operario) if id_operario else None,
                round(horas, 2)
            ))

            total_horas = recalcular_horas_detalle(cursor, id_detalle)
            fase_visible = sincronizar_estado_cliente(cursor, id_detalle, id_operario)

            conn.commit()
            return jsonify({
                'success': True,
                'total_horas': total_horas,
                'fase_actual': fase_visible,
                'mensaje': f'Etapa "{etapa}" guardada ({horas} hrs). Acumulado: {total_horas} hrs. Estatus visible al cliente: {fase_visible}.'
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] GUARDAR ETAPA: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @etapas_bp.route('/api/produccion/etapas/<int:id_etapa>', methods=['PUT'])
    def editar_etapa_guardada(id_etapa):
        data = request.get_json(silent=True) or {}
        id_operario = data.get('id_operario')
        horas = numero(data.get('horas'), 0)

        if horas <= 0:
            return jsonify({'success': False, 'mensaje': 'Las horas trabajadas deben ser mayores a 0.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            asegurar_estructura(cursor, conn)

            cursor.execute("SELECT id_detalle, etapa FROM produccion_etapas WHERE id_etapa = %s", (id_etapa,))
            row = cursor.fetchone()
            if not row:
                return jsonify({'success': False, 'mensaje': 'Etapa no encontrada.'}), 404

            cursor.execute("""
                UPDATE produccion_etapas
                SET id_operario = %s, horas = %s
                WHERE id_etapa = %s
            """, (
                int(id_operario) if id_operario else None,
                round(horas, 2),
                id_etapa
            ))

            total_horas = recalcular_horas_detalle(cursor, row['id_detalle'])
            sincronizar_estado_cliente(cursor, row['id_detalle'])
            conn.commit()
            return jsonify({
                'success': True,
                'total_horas': total_horas,
                'mensaje': f'Etapa "{row["etapa"]}" actualizada. Nuevo acumulado: {total_horas} hrs.'
            }), 200
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] EDITAR ETAPA: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    @etapas_bp.route('/api/produccion/solicitudes-extra-etapa', methods=['POST'])
    def solicitar_material_extra_con_etapa():
        data = request.get_json(silent=True) or {}
        id_detalle = data.get('id_detalle')
        id_material = data.get('id_material')
        cantidad = numero(data.get('cantidad_solicitada'), 0)
        motivo = (data.get('motivo') or '').strip()
        etapa_proceso = (data.get('etapa_proceso') or 'Corte y Armado').strip()
        id_usuario = data.get('id_usuario_solicita') or 6

        if not id_detalle or not id_material or cantidad <= 0 or not motivo:
            return jsonify({'success': False, 'mensaje': 'Completa material, cantidad mayor a 0 y motivo.'}), 400

        conn = None
        cursor = None
        try:
            conn = conectar_db()
            cursor = conn.cursor(dictionary=True)
            asegurar_estructura(cursor, conn)

            cursor.execute("SELECT id_pedido FROM detalle_orden_produccion WHERE id_detalle = %s", (int(id_detalle),))
            det = cursor.fetchone()
            if not det:
                return jsonify({'success': False, 'mensaje': 'Orden de producción no encontrada.'}), 404

            cursor.execute("""
                INSERT INTO solicitudes_material_extra
                    (id_pedido, id_detalle, id_material, id_usuario_solicita,
                     cantidad_solicitada, motivo, etapa_proceso, estado)
                VALUES (%s, %s, %s, %s, %s, %s, %s, 'Pendiente')
            """, (
                int(det['id_pedido']),
                int(id_detalle),
                int(id_material),
                int(id_usuario),
                round(cantidad, 2),
                motivo,
                etapa_proceso
            ))
            conn.commit()
            return jsonify({
                'success': True,
                'mensaje': f'Solicitud de material extra enviada a Almacén para el proceso "{etapa_proceso}".'
            }), 201
        except Exception as e:
            if conn:
                conn.rollback()
            print(f"[ERROR] SOLICITUD EXTRA ETAPA: {e}")
            return jsonify({'success': False, 'mensaje': str(e)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    return etapas_bp