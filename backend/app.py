from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from config import AtelierJSONProvider, conectar_db, UPLOAD_FOLDER
from blueprints.auth_usuarios_bp import crear_blueprint_auth_usuarios
from blueprints.tienda_ventas_bp import crear_blueprint_tienda_ventas
from blueprints.almacen_compras_bp import crear_blueprint_almacen_compras
from blueprints.produccion_logistica_bp import crear_blueprint_produccion_logistica
from blueprints.etapas_produccion_bp import crear_blueprint_etapas_produccion
from blueprints.personalizacion_bp import crear_blueprint_personalizacion

app = Flask(__name__)
app.json = AtelierJSONProvider(app)
CORS(app)

app.register_blueprint(crear_blueprint_auth_usuarios(conectar_db))
app.register_blueprint(crear_blueprint_tienda_ventas(conectar_db))
app.register_blueprint(crear_blueprint_almacen_compras(conectar_db))
app.register_blueprint(crear_blueprint_produccion_logistica(conectar_db))
app.register_blueprint(crear_blueprint_etapas_produccion(conectar_db))
app.register_blueprint(crear_blueprint_personalizacion(conectar_db))

@app.route('/uploads/<path:filename>', methods=['GET'])
def servir_upload(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'success': True, 'sistema': 'Atelier API v2', 'puerto': 5001}), 200


if __name__ == '__main__':
    app.run(debug=True, port=5001)