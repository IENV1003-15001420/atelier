import os
import json
from decimal import Decimal
import mysql.connector
from flask.json.provider import DefaultJSONProvider

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

FASES_KANBAN = ['Pendiente', 'Corte y Armado', 'Barnizado y Secado', 'Control Calidad', 'Terminado']
ESTADOS_COMPRA = ['Solicitado', 'Aprobado', 'Surtida', 'Cancelado']
COLORES_DISPONIBLES = [
    {'nombre': 'Madera Natural', 'hex': '#c89d6c'},
    {'nombre': 'Nogal Parota', 'hex': '#6e472b'},
    {'nombre': 'Nogal Oscuro', 'hex': '#462c1c'},
    {'nombre': 'Rojo Cetro', 'hex': '#6b1d24'},
    {'nombre': 'Blanco Brillante', 'hex': '#f5f2ec'},
    {'nombre': 'Gris Ceniza', 'hex': '#8c949c'},
    {'nombre': 'Negro Mate', 'hex': '#2b2b2b'}
]


class AtelierJSONProvider(DefaultJSONProvider):
    """Convierte los decimales de MySQL a números JSON."""

    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)


def detectar_db_config():
    host = os.getenv('ATELIER_DB_HOST', 'localhost')
    database = os.getenv('ATELIER_DB_NAME', 'atelier_db')
    usuario_env = os.getenv('ATELIER_DB_USER')

    if usuario_env:
        candidatos = [{
            'host': host,
            'user': usuario_env,
            'password': os.getenv('ATELIER_DB_PASSWORD', ''),
            'database': database,
            'use_pure': True
        }]
    else:
        candidatos = [
            {'host': '127.0.0.1', 'port': 8889, 'user': 'root', 'password': 'root', 'database': database, 'use_pure': True},
            {'host': host, 'user': 'liz', 'password': os.getenv('ATELIER_DB_PASSWORD', 'root'), 'database': database, 'use_pure': True},
            {'host': host, 'user': 'root', 'password': '', 'database': database, 'use_pure': True}
        ]

    for candidato in candidatos:
        try:
            prueba = mysql.connector.connect(**candidato, connection_timeout=3)
            prueba.close()
            print(f"[OK] MySQL conectado: {candidato['user']}@{candidato['host']}/{database}")
            return candidato
        except Exception:
            continue

    return candidatos[0]


db_config = detectar_db_config()


def conectar_db():
    return mysql.connector.connect(**db_config)


def numero(valor, default=0.0):
    try:
        return float(valor)
    except (TypeError, ValueError):
        return default


def parsear_accesorios(accesorios_raw):
    if not accesorios_raw:
        return []
    if isinstance(accesorios_raw, list):
        return accesorios_raw
    try:
        datos = json.loads(accesorios_raw)
        return datos if isinstance(datos, list) else []
    except Exception:
        return []


def calcular_insumos_item(cursor, id_producto, cantidad, factor_tamano=1.0, accesorios=None):
    """Calcula los insumos exactos según la receta base, el tamaño modificado y los accesorios."""
    cantidad = max(1, int(cantidad or 1))
    factor = max(0.5, numero(factor_tamano, 1.0))
    acumulado = {}

    cursor.execute("""
        SELECT r.id_material, r.cantidad_necesaria, r.escala_con_tamano,
               m.nombre, m.unidad_medida, m.stock_actual, m.stock_minimo, m.costo_unitario,
               m.viene_en_caja, m.unidades_por_caja, m.id_proveedor
        FROM receta_proceso_producto r
        INNER JOIN materia_prima m ON r.id_material = m.id_material
        WHERE r.id_producto = %s
    """, (int(id_producto),))
    receta = cursor.fetchall()

    for r in receta:
        id_mat = r['id_material']
        escala = factor if int(r.get('escala_con_tamano', 1)) == 1 else 1.0
        req = round(float(r['cantidad_necesaria']) * cantidad * escala, 2)
        if id_mat not in acumulado:
            acumulado[id_mat] = {
                'id_material': id_mat,
                'nombre': r['nombre'],
                'unidad_medida': r['unidad_medida'],
                'stock_actual': float(r['stock_actual']),
                'stock_minimo': float(r['stock_minimo'] or 0),
                'costo_unitario': float(r['costo_unitario']),
                'viene_en_caja': bool(r['viene_en_caja']),
                'unidades_por_caja': float(r['unidades_por_caja'] or 1),
                'id_proveedor': r['id_proveedor'],
                'cantidad_requerida': 0.0
            }
        acumulado[id_mat]['cantidad_requerida'] = round(acumulado[id_mat]['cantidad_requerida'] + req, 2)

    for acc in parsear_accesorios(accesorios):
        id_mat = acc.get('id_material')
        if not id_mat:
            continue
        cant_acc = round(numero(acc.get('cantidad_material'), 1.0) * cantidad, 2)
        if id_mat not in acumulado:
            cursor.execute("""
                SELECT id_material, nombre, unidad_medida, stock_actual, stock_minimo, costo_unitario,
                       viene_en_caja, unidades_por_caja, id_proveedor
                FROM materia_prima
                WHERE id_material = %s
            """, (int(id_mat),))
            m = cursor.fetchone()
            if not m:
                continue
            acumulado[id_mat] = {
                'id_material': m['id_material'],
                'nombre': m['nombre'],
                'unidad_medida': m['unidad_medida'],
                'stock_actual': float(m['stock_actual']),
                'stock_minimo': float(m['stock_minimo'] or 0),
                'costo_unitario': float(m['costo_unitario']),
                'viene_en_caja': bool(m['viene_en_caja']),
                'unidades_por_caja': float(m['unidades_por_caja'] or 1),
                'id_proveedor': m['id_proveedor'],
                'cantidad_requerida': 0.0
            }
        acumulado[id_mat]['cantidad_requerida'] = round(acumulado[id_mat]['cantidad_requerida'] + cant_acc, 2)

    return list(acumulado.values())

import smtplib
from email.message import EmailMessage

MAIL_USER = 'ateliercarpinteria2026@gmail.com'
# Pega aquí las 16 letras que te dio Google (sin espacios).
# IMPORTANTE: borra esta clave antes de hacer git push a tu repositorio público.
MAIL_APP_PASSWORD = os.getenv('ATELIER_MAIL_PASSWORD', 'jvfx fatb vyzw qfin')


def enviar_correo_atelier(destinatario, asunto, cuerpo):
    """Envía un correo real desde ateliercarpinteria2026@gmail.com usando Gmail SMTP."""
    clave = (MAIL_APP_PASSWORD or '').replace(' ', '').strip()
    if not clave or clave == 'PEGA_AQUI_LAS_16_LETRAS':
        return False, 'Falta configurar la contraseña de aplicación de Gmail en config.py.'

    try:
        msg = EmailMessage()
        msg['Subject'] = asunto
        msg['From'] = f'Mueblería Atelier <{MAIL_USER}>'
        msg['To'] = destinatario
        msg.set_content(cuerpo)

        with smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=10) as smtp:
            smtp.login(MAIL_USER, clave)
            smtp.send_message(msg)
        return True, 'Correo enviado correctamente.'
    except Exception as e:
        print(f'[ERROR CORREO] {e}')
        return False, str(e)