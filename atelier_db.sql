-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Servidor: localhost:8889
-- Tiempo de generación: 03-12-2026 a las 18:34:25
-- Versión del servidor: 8.0.44
-- Versión de PHP: 8.3.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `atelier_db`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `accesorios_catalogo`
--

CREATE TABLE `accesorios_catalogo` (
  `id_accesorio` int NOT NULL,
  `nombre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `precio_extra` decimal(10,2) NOT NULL DEFAULT '0.00',
  `id_material` int DEFAULT NULL,
  `cantidad_material` decimal(10,2) NOT NULL DEFAULT '1.00',
  `activo` tinyint(1) DEFAULT '1',
  `imagen_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `accesorios_catalogo`
--

INSERT INTO `accesorios_catalogo` (`id_accesorio`, `nombre`, `descripcion`, `precio_extra`, `id_material`, `cantidad_material`, `activo`, `imagen_url`) VALUES
(1, 'Asiento / Cojín Tapizado en Lino', 'Tapizado ergonómico en tela lino con espuma alta densidad', 550.00, 10, 1.00, 1, NULL),
(2, 'Jaladeras Metálicas Negro Mate (Set x4)', 'Herrajes decorativos minimalistas de acero', 380.00, 17, 4.00, 1, 'http://localhost:5001/uploads/mueble_ea7001ee79.jpeg'),
(3, 'Iluminación LED Cálida con Sensor', 'Tira LED interior con encendido automático', 650.00, 18, 2.00, 1, 'http://localhost:5001/uploads/mueble_e5b0dfc59f.jpeg'),
(4, 'Correderas Cierre Suave Reforzadas', 'Upgrade de herrajes de extensión silenciosa', 490.00, 6, 2.00, 1, NULL),
(5, 'Cerradura Residencial Alta Seguridad', 'Chapa de acero inoxidable con doble pasador', 1250.00, 16, 1.00, 1, NULL),
(6, 'Acabado Protector UV Extra (Intemperie)', 'Doble capa de sellador marino anti-humedad', 620.00, 12, 1.00, 1, NULL),
(7, 'Forrado de Cojín en Piel Cognac', 'Tapizado ergonómico en piel sintética color coñac con costura reforzada', 550.00, NULL, 1.00, 1, 'http://localhost:5001/uploads/mueble_cb4c70cc5c.jpeg'),
(8, 'Iluminación LED Cálida en Resina', 'Tira LED cálida oculta bajo el río de resina epóxica', 650.00, NULL, 1.00, 1, 'http://localhost:5001/uploads/mueble_4689658947.jpeg'),
(9, 'Repisa Inferior de Madera Sólida', 'Entrepano inferior en madera a juego para revistas y decoración', 950.00, NULL, 1.00, 1, 'http://localhost:5001/uploads/mueble_74467945bd.jpeg'),
(10, 'Cargador Inalámbrico Empotrado', 'Base de carga inalámbrica Qi y puerto USB-C integrados a ras de la cubierta', 680.00, NULL, 1.00, 1, 'http://localhost:5001/uploads/mueble_32372d763b.jpeg'),
(11, 'Elevador de Monitor en Madera', 'Soporte ergonómico de escritorio fabricado en madera a juego', 590.00, NULL, 1.00, 1, 'http://localhost:5001/uploads/mueble_9488d3e169.jpeg'),
(12, 'Cerradura Inteligente Biométrica', 'Cerradura digital negro mate con huella dactilar y teclado táctil', 2450.00, NULL, 1.00, 1, 'http://localhost:5001/uploads/mueble_c9f0dff53b.jpeg'),
(13, 'Inserto de Cristal Esmerilado', 'Panel vertical de cristal templado esmerilado con marco de madera', 1650.00, NULL, 1.00, 1, 'http://localhost:5001/uploads/mueble_86bf4cf3d2.jpeg');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `compras_insumos`
--

CREATE TABLE `compras_insumos` (
  `id_compra` int NOT NULL,
  `id_pedido` int DEFAULT NULL,
  `id_proveedor` int NOT NULL,
  `id_material` int NOT NULL,
  `id_usuario_solicita` int NOT NULL,
  `cantidad` decimal(10,2) NOT NULL,
  `unidad_solicitud` enum('Unidad','Caja') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Unidad',
  `unidades_totales` decimal(10,2) NOT NULL DEFAULT '0.00',
  `costo_total` decimal(10,2) NOT NULL,
  `estado` enum('Solicitado','Aprobado','Surtida','Cancelado') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Solicitado',
  `notas` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_compra` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `compras_insumos`
--

INSERT INTO `compras_insumos` (`id_compra`, `id_pedido`, `id_proveedor`, `id_material`, `id_usuario_solicita`, `cantidad`, `unidad_solicitud`, `unidades_totales`, `costo_total`, `estado`, `notas`, `fecha_compra`) VALUES
(1, 105, 2, 3, 2, 7.00, 'Unidad', 7.00, 4060.00, 'Surtida', 'Faltante para Pedido #105', '2026-11-25 00:05:44'),
(2, 111, 1, 1, 1, 150.00, 'Unidad', 150.00, 48000.00, 'Surtida', 'Faltante para Pedido #111', '2026-11-27 01:41:35'),
(3, 111, 4, 9, 1, 50.00, 'Unidad', 50.00, 7250.00, 'Surtida', 'Faltante para Pedido #111', '2026-11-27 01:41:44'),
(4, 111, 4, 14, 1, 600.00, 'Caja', 30000.00, 360000.00, 'Surtida', 'Faltante para Pedido #111', '2026-11-27 01:41:54'),
(5, 111, 2, 15, 1, 40.00, 'Unidad', 40.00, 8800.00, 'Surtida', 'Faltante para Pedido #111', '2026-11-27 01:42:05'),
(6, 111, 2, 5, 1, 80.00, 'Unidad', 80.00, 32800.00, 'Surtida', 'Faltante para Pedido #111', '2026-11-27 01:42:12');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detalle_orden_produccion`
--

CREATE TABLE `detalle_orden_produccion` (
  `id_detalle` int NOT NULL,
  `id_pedido` int NOT NULL,
  `id_producto` int NOT NULL,
  `cantidad` int NOT NULL DEFAULT '1',
  `tamano_seleccionado` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Estándar (100%)',
  `factor_tamano` decimal(5,2) NOT NULL DEFAULT '1.00',
  `color_seleccionado` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Madera Natural',
  `accesorios_json` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `requiere_instalacion` tinyint(1) NOT NULL DEFAULT '0',
  `costo_instalacion` decimal(10,2) NOT NULL DEFAULT '0.00',
  `subtotal` decimal(10,2) NOT NULL,
  `insumos_liberados` tinyint(1) NOT NULL DEFAULT '0',
  `id_operario_asignado` int DEFAULT NULL,
  `fase_kanban` enum('Pendiente','Corte y Armado','Barnizado y Secado','Control Calidad','Terminado') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Pendiente',
  `horas_invertidas` decimal(5,2) DEFAULT '0.00',
  `calificacion_cliente` tinyint DEFAULT NULL,
  `comentario_resena` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `fecha_actualizacion` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `detalle_orden_produccion`
--

INSERT INTO `detalle_orden_produccion` (`id_detalle`, `id_pedido`, `id_producto`, `cantidad`, `tamano_seleccionado`, `factor_tamano`, `color_seleccionado`, `accesorios_json`, `requiere_instalacion`, `costo_instalacion`, `subtotal`, `insumos_liberados`, `id_operario_asignado`, `fase_kanban`, `horas_invertidas`, `calificacion_cliente`, `comentario_resena`, `fecha_actualizacion`) VALUES
(1, 101, 1, 2, 'Estándar (100%)', 1.00, 'Madera Natural', '[]', 0, 0.00, 3700.00, 1, 6, 'Corte y Armado', 4.50, NULL, NULL, '2026-11-21 20:30:58'),
(2, 101, 2, 1, 'Estándar (100%)', 1.00, 'Nogal Parota', '[]', 0, 0.00, 7400.00, 1, 7, 'Barnizado y Secado', 12.00, NULL, NULL, '2026-11-21 20:30:58'),
(3, 102, 3, 1, 'Grande (130%)', 1.30, 'Nogal Oscuro', '[{\"id_accesorio\":3,\"nombre\":\"Iluminación LED Cálida con Sensor\",\"precio_extra\":650,\"id_material\":18,\"cantidad_material\":2}]', 1, 1200.00, 12900.00, 1, NULL, 'Pendiente', 0.00, NULL, NULL, '2026-11-21 22:39:01'),
(4, 103, 5, 1, 'Estándar (100%)', 1.00, 'Rojo Cetro', '[]', 1, 1100.00, 9800.00, 1, 7, 'Terminado', 16.00, NULL, NULL, '2026-11-21 20:30:58'),
(5, 104, 4, 1, 'Estándar (100%)', 1.00, 'Madera Natural', '[]', 0, 0.00, 5200.00, 1, 6, 'Terminado', 10.00, 5, 'Excelente acabado en la madera y entrega puntual.', '2026-11-21 20:30:58'),
(6, 105, 1, 1, 'Estándar (100%)', 1.00, 'Negro Mate', '[{\"id_accesorio\": 1, \"nombre\": \"Asiento / Cojín Tapizado en Lino\", \"precio_extra\": 550.0, \"id_material\": 10, \"cantidad_material\": 1.0}]', 1, 250.00, 2400.00, 1, NULL, 'Pendiente', 0.00, NULL, NULL, '2026-11-25 00:05:53'),
(7, 105, 2, 1, 'Estándar (100%)', 1.00, 'Nogal Parota', '[]', 0, 0.00, 7400.00, 1, NULL, 'Pendiente', 0.00, NULL, NULL, '2026-11-25 00:05:53'),
(8, 106, 2, 2, 'Estándar (100%)', 1.00, 'Nogal Parota', '[]', 0, 0.00, 14800.00, 1, 6, 'Corte y Armado', 2.00, NULL, NULL, '2026-11-25 17:41:09'),
(9, 107, 1, 1, 'Estándar (100%)', 1.00, 'Madera Natural', '[{\"id_accesorio\": 1, \"nombre\": \"Asiento / Cojín Tapizado en Lino\", \"precio_extra\": 550.0, \"id_material\": 10, \"cantidad_material\": 1.0}]', 1, 250.00, 2400.00, 1, NULL, 'Pendiente', 0.00, NULL, NULL, '2026-11-27 01:37:08'),
(10, 108, 5, 1, 'Estándar (100%)', 1.00, 'Rojo Cetro', '[]', 1, 1100.00, 9800.00, 0, NULL, 'Pendiente', 0.00, NULL, NULL, '2026-11-25 17:42:45'),
(11, 109, 1, 1, 'A medida (120%)', 1.20, 'Madera Natural', '[]', 0, 0.00, 2220.00, 1, 10, 'Terminado', 3.00, NULL, NULL, '2026-11-27 01:49:02'),
(12, 110, 2, 1, 'Estándar (100%)', 1.00, 'Nogal Parota', '[{\"id_accesorio\": 1, \"nombre\": \"Asiento / Cojín Tapizado en Lino\", \"precio_extra\": 550.0, \"id_material\": 10, \"cantidad_material\": 1.0}]', 1, 450.00, 7950.00, 0, NULL, 'Pendiente', 0.00, NULL, NULL, '2026-11-27 01:31:00'),
(13, 111, 1, 100, 'Estándar (100%)', 1.00, 'Madera Natural', '[]', 0, 0.00, 185000.00, 0, NULL, 'Pendiente', 0.00, NULL, NULL, '2026-11-27 01:39:23');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `logistica_instalacion`
--

CREATE TABLE `logistica_instalacion` (
  `id_envio` int NOT NULL,
  `id_pedido` int NOT NULL,
  `id_chofer` int DEFAULT NULL,
  `id_instalador` int DEFAULT NULL,
  `requiere_instalacion` tinyint(1) NOT NULL DEFAULT '0',
  `direccion_entrega` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_programada` datetime DEFAULT NULL,
  `estado_entrega` enum('Programado','En Ruta','Instalando','Finalizado') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Programado',
  `evidencia_foto_url` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_entrega` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `logistica_instalacion`
--

INSERT INTO `logistica_instalacion` (`id_envio`, `id_pedido`, `id_chofer`, `id_instalador`, `requiere_instalacion`, `direccion_entrega`, `fecha_programada`, `estado_entrega`, `evidencia_foto_url`, `fecha_entrega`) VALUES
(1, 103, 9, 8, 1, 'Blvd. Campestre #410, León, Gto.', '2026-11-22 10:00:00', 'Programado', NULL, NULL),
(2, 104, 9, NULL, 0, 'Blvd. Campestre #410, León, Gto.', '2026-11-19 16:00:00', 'Finalizado', NULL, '2026-11-19 19:00:00'),
(3, 109, 12, NULL, 0, '8 de marzo', '2026-11-26 19:50:00', 'Finalizado', NULL, '2026-11-26 19:50:25');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `materia_prima`
--

CREATE TABLE `materia_prima` (
  `id_material` int NOT NULL,
  `nombre` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `unidad_medida` varchar(25) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `viene_en_caja` tinyint(1) NOT NULL DEFAULT '0',
  `unidades_por_caja` decimal(10,2) NOT NULL DEFAULT '1.00',
  `stock_actual` decimal(10,2) NOT NULL DEFAULT '0.00',
  `stock_minimo` decimal(10,2) NOT NULL DEFAULT '5.00',
  `costo_unitario` decimal(10,2) NOT NULL,
  `id_proveedor` int DEFAULT NULL,
  `activo` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `materia_prima`
--

INSERT INTO `materia_prima` (`id_material`, `nombre`, `unidad_medida`, `viene_en_caja`, `unidades_por_caja`, `stock_actual`, `stock_minimo`, `costo_unitario`, `id_proveedor`, `activo`) VALUES
(1, 'Tablón Madera de Pino Estufado 2.40m', 'Piezas', 0, 1.00, 190.20, 10.00, 320.00, 1, 1),
(2, 'Tablón Parota / Caoba Sólida 2.40m', 'Piezas', 0, 1.00, 13.50, 5.00, 1450.00, 1, 1),
(3, 'Resina Epóxica Cristal Alto Brillo', 'Litros', 0, 1.00, 8.50, 4.00, 580.00, 2, 1),
(4, 'Hoja Melamina Nogal 16mm (1.22x2.44m)', 'Hojas', 0, 1.00, 26.10, 8.00, 890.00, 3, 1),
(5, 'Laca Poliuretano Mate Transparente', 'Litros', 0, 1.00, 96.32, 5.00, 410.00, 2, 1),
(6, 'Kit Correderas Telescópicas y Bisagras', 'Juegos', 1, 10.00, 44.80, 15.00, 185.00, 3, 1),
(7, 'Clavos de Acero Carpintero 2\"', 'Piezas', 1, 500.00, 2423.20, 500.00, 0.35, 4, 1),
(8, 'Pijas para Madera 1.5\"', 'Piezas', 1, 200.00, 1223.00, 400.00, 0.80, 4, 1),
(9, 'Pegamento Blanco Carpintero PVA', 'Litros', 0, 1.00, 67.20, 5.00, 145.00, 4, 1),
(10, 'Tela Lino Tapicería Premium', 'Metros', 0, 1.00, 23.00, 6.00, 260.00, 4, 1),
(11, 'Espuma Alta Densidad 5cm', 'Metros', 0, 1.00, 16.00, 4.00, 210.00, 4, 1),
(12, 'Sellador Poliuretano Exterior UV', 'Litros', 0, 1.00, 15.00, 4.00, 460.00, 2, 1),
(13, 'Tapacanto PVC Nogal 19mm', 'Metros', 0, 1.00, 96.60, 30.00, 14.00, 3, 1),
(14, 'Lija para Madera Grano 120/220', 'Piezas', 1, 50.00, 30122.40, 40.00, 12.00, 4, 1),
(15, 'Tinte Entonador para Madera', 'Litros', 0, 1.00, 53.36, 4.00, 220.00, 2, 1),
(16, 'Chapa y Cerradura Residencial Seguridad', 'Piezas', 1, 6.00, 12.00, 4.00, 680.00, 3, 1),
(17, 'Jaladeras Metálicas Negro Mate', 'Piezas', 1, 20.00, 54.00, 15.00, 55.00, 3, 1),
(18, 'Tira LED Cálida con Sensor de Apertura', 'Metros', 0, 1.00, 18.00, 5.00, 165.00, 3, 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mensajes_contacto`
--

CREATE TABLE `mensajes_contacto` (
  `id_mensaje` int NOT NULL,
  `nombre` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `correo` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mensaje` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `respuesta` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `estado` enum('Pendiente','Respondido') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pendiente',
  `id_usuario_responde` int DEFAULT NULL,
  `fecha_envio` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_respuesta` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `mensajes_contacto`
--

INSERT INTO `mensajes_contacto` (`id_mensaje`, `nombre`, `correo`, `mensaje`, `respuesta`, `estado`, `id_usuario_responde`, `fecha_envio`, `fecha_respuesta`) VALUES
(1, 'Carlos Alberto', 'carlosguerreroconsejeria@gmail.com', 'Silla Gamer', NULL, 'Pendiente', NULL, '2026-11-21 21:53:44', NULL),
(2, 'Carlos Alberto', 'carlosguerreroconsejeria@gmail.com', 'Mesa Gamer', NULL, 'Pendiente', NULL, '2026-11-21 22:06:54', NULL),
(3, 'Carlos Alberto', 'carlosguerreroconsejeria@gmail.com', 'Mesa Gamer', NULL, 'Pendiente', NULL, '2026-11-21 22:06:57', NULL),
(4, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:40:57', NULL),
(5, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:40:59', NULL),
(6, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:00', NULL),
(7, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:00', NULL),
(8, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:00', NULL),
(9, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:00', NULL),
(10, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:18', NULL),
(11, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:19', NULL),
(12, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:20', NULL),
(13, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:20', NULL),
(14, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:20', NULL),
(15, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:20', NULL),
(16, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:38', NULL),
(17, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:39', NULL),
(18, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:40', NULL),
(19, 'Romo', 'emmanuel96.romo00@gmail.com', 'quiero una silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:41:40', NULL),
(20, 'Romo', 'emmanuel96.romo00@gmail.com', 'silla gamer', NULL, 'Pendiente', NULL, '2026-11-24 23:52:26', NULL),
(21, 'Romo', 'emmanuel96.romo00@gmail.com', 'silla', NULL, 'Pendiente', NULL, '2026-11-24 23:52:45', NULL),
(22, 'Romo', 'emmanuel96.romo00@gmail.com', 'silla gamer', 'simon', 'Respondido', 3, '2026-11-24 23:57:02', '2026-11-24 23:57:45'),
(23, 'Carlos Alberto', 'carlosguerreroconsejeria@gmail.com', 'repisa', NULL, 'Pendiente', NULL, '2026-11-26 19:01:11', NULL),
(24, 'Romo', 'emmanuel96.romo00@gmail.com', 'Esto es una prueba', NULL, 'Pendiente', NULL, '2026-11-27 01:20:06', NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mermas_produccion`
--

CREATE TABLE `mermas_produccion` (
  `id_merma` int NOT NULL,
  `id_detalle` int NOT NULL,
  `id_pedido` int NOT NULL,
  `id_material` int NOT NULL,
  `id_usuario_reporta` int DEFAULT NULL,
  `tipo_merma` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `cantidad_merma` decimal(10,2) NOT NULL,
  `costo_merma` decimal(10,2) NOT NULL DEFAULT '0.00',
  `motivo` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_registro` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `mermas_produccion`
--

INSERT INTO `mermas_produccion` (`id_merma`, `id_detalle`, `id_pedido`, `id_material`, `id_usuario_reporta`, `tipo_merma`, `cantidad_merma`, `costo_merma`, `motivo`, `fecha_registro`) VALUES
(1, 5, 104, 1, 6, 'Madera con nudo/fractura', 0.25, 80.00, 'Se detectó grieta interna al cepillar el extremo del tablón de pino.', '2026-11-21 20:30:58');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `pedidos`
--

CREATE TABLE `pedidos` (
  `id_pedido` int NOT NULL,
  `id_cliente` int DEFAULT NULL,
  `id_vendedor` int DEFAULT NULL,
  `tipo_venta` enum('En Linea','Fisico') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'En Linea',
  `metodo_pago` enum('Tarjeta En Linea','Efectivo','Tarjeta Fisica') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Tarjeta En Linea',
  `cliente_fisico_nombre` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cliente_fisico_telefono` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cliente_fisico_direccion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `cliente_fisico_email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tarjeta_ultimos4` varchar(4) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `requiere_instalacion` tinyint(1) NOT NULL DEFAULT '0',
  `costo_instalacion` decimal(10,2) NOT NULL DEFAULT '0.00',
  `envio_gratis` tinyint(1) NOT NULL DEFAULT '1',
  `subtotal_productos` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total` decimal(10,2) NOT NULL,
  `estado_pedido` enum('Cotizacion','Pagado','Validacion Almacen','Esperando Insumos','En Produccion','Listo Envio','En Ruta','Instalando','Entregado') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Validacion Almacen',
  `fecha_pedido` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `pedidos`
--

INSERT INTO `pedidos` (`id_pedido`, `id_cliente`, `id_vendedor`, `tipo_venta`, `metodo_pago`, `cliente_fisico_nombre`, `cliente_fisico_telefono`, `cliente_fisico_direccion`, `cliente_fisico_email`, `tarjeta_ultimos4`, `requiere_instalacion`, `costo_instalacion`, `envio_gratis`, `subtotal_productos`, `total`, `estado_pedido`, `fecha_pedido`) VALUES
(101, 5, NULL, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '4242', 0, 0.00, 1, 11100.00, 11100.00, 'En Produccion', '2026-11-20 00:25:50'),
(102, 5, NULL, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '8819', 1, 1200.00, 1, 12900.00, 14100.00, 'En Produccion', '2026-11-20 16:15:00'),
(103, 5, 3, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '5100', 1, 1100.00, 1, 9800.00, 10900.00, 'Listo Envio', '2026-11-20 20:30:00'),
(104, 5, 3, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '4242', 0, 0.00, 1, 5200.00, 5200.00, 'Entregado', '2026-11-18 22:00:00'),
(105, 5, NULL, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '1234', 1, 250.00, 1, 9800.00, 10050.00, 'En Produccion', '2026-11-21 23:11:13'),
(106, 5, NULL, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '1234', 0, 0.00, 1, 14800.00, 14800.00, 'En Produccion', '2026-11-21 23:13:34'),
(107, 5, NULL, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '1234', 1, 250.00, 1, 2400.00, 2650.00, 'En Produccion', '2026-11-25 00:03:41'),
(108, 5, NULL, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '1111', 1, 1100.00, 1, 9800.00, 10900.00, 'Validacion Almacen', '2026-11-25 17:42:45'),
(109, 13, NULL, 'En Linea', 'Tarjeta En Linea', NULL, NULL, NULL, NULL, '6666', 0, 0.00, 1, 2220.00, 2220.00, 'Entregado', '2026-11-27 01:26:48'),
(110, NULL, 3, 'Fisico', 'Efectivo', 'Romo', '4775687777', 'villas', 'romo@gmail.com', NULL, 1, 450.00, 1, 7950.00, 8400.00, 'Validacion Almacen', '2026-11-27 01:31:00'),
(111, NULL, 1, 'Fisico', 'Efectivo', 'cardiel', '477712312334', 'UtL San Carlos', 'cardiel@utl.com', NULL, 0, 0.00, 1, 185000.00, 185000.00, 'Validacion Almacen', '2026-11-27 01:39:23');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `produccion_etapas`
--

CREATE TABLE `produccion_etapas` (
  `id_etapa` int NOT NULL,
  `id_detalle` int NOT NULL,
  `etapa` varchar(80) NOT NULL,
  `id_operario` int DEFAULT NULL,
  `horas` decimal(6,2) NOT NULL DEFAULT '0.00',
  `fecha_registro` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `produccion_etapas`
--

INSERT INTO `produccion_etapas` (`id_etapa`, `id_detalle`, `etapa`, `id_operario`, `horas`, `fecha_registro`) VALUES
(1, 8, 'Corte y Armado', 6, 2.00, '2026-11-25 11:41:09'),
(2, 11, 'Corte y Armado', 6, 1.00, '2026-11-26 19:47:17'),
(3, 11, 'Barnizado y Secado', 7, 1.50, '2026-11-26 19:47:51'),
(4, 11, 'Control Calidad', 10, 0.50, '2026-11-26 19:48:12');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `productos`
--

CREATE TABLE `productos` (
  `id_producto` int NOT NULL,
  `nombre` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `categoria` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `precio_venta` decimal(10,2) NOT NULL,
  `costo_instalacion` decimal(10,2) NOT NULL DEFAULT '650.00',
  `largo_base_cm` decimal(6,2) NOT NULL DEFAULT '100.00',
  `ancho_base_cm` decimal(6,2) NOT NULL DEFAULT '60.00',
  `alto_base_cm` decimal(6,2) NOT NULL DEFAULT '75.00',
  `color_base` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Madera Natural',
  `tiempo_estimado_horas` int NOT NULL DEFAULT '8',
  `requiere_instalacion` tinyint(1) DEFAULT '0',
  `imagen_url` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `productos`
--

INSERT INTO `productos` (`id_producto`, `nombre`, `descripcion`, `categoria`, `precio_venta`, `costo_instalacion`, `largo_base_cm`, `ancho_base_cm`, `alto_base_cm`, `color_base`, `tiempo_estimado_horas`, `requiere_instalacion`, `imagen_url`, `activo`) VALUES
(1, 'Silla de Comedor Clásica', 'Silla ergonómica de madera de pino estufado con respaldo curvo y acabado en laca mate.', 'Comedor', 1850.00, 250.00, 50.00, 52.00, 92.00, 'Madera Natural', 6, 0, '/silla-comedor.jpg', 1),
(2, 'Mesa de Centro con Resina Epóxica', 'Tablón natural de parota con río de resina cristal alto brillo y base reforzada.', 'Sala', 7400.00, 450.00, 120.00, 70.00, 45.00, 'Nogal Parota', 18, 0, '/mesa-centro.jpg', 1),
(3, 'Clóset Modular de Melamina', 'Clóset de melamina 16mm con cajoneras, maletero superior y tapacantos de PVC.', 'Recámara', 12900.00, 1200.00, 200.00, 60.00, 240.00, 'Nogal Oscuro', 14, 1, '/closet.jpg', 1),
(4, 'Escritorio de Oficina Minimalista', 'Cubierta de madera sólida con 3 cajones laterales y correderas telescópicas.', 'Oficina', 5200.00, 450.00, 140.00, 65.00, 75.00, 'Madera Natural', 10, 0, '/escritorio.jpg', 1),
(5, 'Puerta Principal de Madera Sólida', 'Puerta exterior en caoba machihembrada con sellador UV y marco perimetral.', 'Exterior', 9800.00, 1100.00, 95.00, 5.00, 215.00, 'Rojo Cetro', 16, 1, '/puerta-madera.jpg', 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `producto_accesorios`
--

CREATE TABLE `producto_accesorios` (
  `id_prod_acc` int NOT NULL,
  `id_producto` int NOT NULL,
  `id_accesorio` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `producto_accesorios`
--

INSERT INTO `producto_accesorios` (`id_prod_acc`, `id_producto`, `id_accesorio`) VALUES
(3, 1, 7),
(10, 2, 8),
(11, 2, 9),
(28, 3, 2),
(29, 3, 3),
(30, 4, 10),
(31, 4, 11),
(38, 5, 12),
(39, 5, 13);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `producto_colores`
--

CREATE TABLE `producto_colores` (
  `id_prod_color` int NOT NULL,
  `id_producto` int NOT NULL,
  `nombre_color` varchar(80) NOT NULL,
  `hex_color` varchar(20) NOT NULL DEFAULT '#6b4226',
  `orden` int NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `producto_colores`
--

INSERT INTO `producto_colores` (`id_prod_color`, `id_producto`, `nombre_color`, `hex_color`, `orden`) VALUES
(22, 1, 'Madera Natural', '#c89d6c', 1),
(23, 1, 'Nogal Parota', '#6e472b', 2),
(24, 1, 'Nogal Oscuro', '#462c1c', 3),
(34, 2, 'Madera Natural', '#c89d6c', 1),
(35, 2, 'Nogal Parota', '#6e472b', 2),
(36, 2, 'Nogal Oscuro', '#462c1c', 3),
(61, 3, 'Madera Natural', '#c89d6c', 1),
(62, 3, 'Nogal Parota', '#6e472b', 2),
(63, 3, 'Nogal Oscuro', '#462c1c', 3),
(64, 4, 'Madera Natural', '#c89d6c', 1),
(65, 4, 'Nogal Parota', '#6e472b', 2),
(66, 4, 'Nogal Oscuro', '#462c1c', 3),
(76, 5, 'Madera Natural', '#c89d6c', 1),
(77, 5, 'Nogal Parota', '#6e472b', 2),
(78, 5, 'Nogal Oscuro', '#462c1c', 3);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `producto_imagenes_combinaciones`
--

CREATE TABLE `producto_imagenes_combinaciones` (
  `id_combinacion` int NOT NULL,
  `id_producto` int NOT NULL,
  `color_nombre` varchar(80) NOT NULL,
  `accesorios_clave` varchar(120) NOT NULL DEFAULT '',
  `etiqueta_combinacion` varchar(255) DEFAULT NULL,
  `imagen_url` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `producto_imagenes_combinaciones`
--

INSERT INTO `producto_imagenes_combinaciones` (`id_combinacion`, `id_producto`, `color_nombre`, `accesorios_clave`, `etiqueta_combinacion`, `imagen_url`) VALUES
(22, 1, 'Madera Natural', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_3d26285178.jpg'),
(23, 1, 'Madera Natural', '7', 'Forrado de Cojín en Piel Cognac', 'http://localhost:5001/uploads/mueble_ec8f839651.jpeg'),
(24, 1, 'Nogal Parota', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_1857a86944.jpeg'),
(25, 1, 'Nogal Parota', '7', 'Forrado de Cojín en Piel Cognac', 'http://localhost:5001/uploads/mueble_c6f20a38b4.jpeg'),
(26, 1, 'Nogal Oscuro', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_5c71b35dea.jpeg'),
(27, 1, 'Nogal Oscuro', '7', 'Forrado de Cojín en Piel Cognac', 'http://localhost:5001/uploads/mueble_1231dc9730.jpeg'),
(64, 2, 'Madera Natural', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_1f66cb3e5c.jpeg'),
(65, 2, 'Madera Natural', '8', 'Iluminación LED Cálida en Resina', 'http://localhost:5001/uploads/mueble_1626ba5865.jpeg'),
(66, 2, 'Madera Natural', '9', 'Repisa Inferior de Madera Sólida', 'http://localhost:5001/uploads/mueble_977dff413d.jpeg'),
(67, 2, 'Madera Natural', '8,9', 'Iluminación LED Cálida en Resina + Repisa Inferior de Madera Sólida', 'http://localhost:5001/uploads/mueble_98c2f5632f.jpeg'),
(68, 2, 'Nogal Parota', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_d023171133.jpg'),
(69, 2, 'Nogal Parota', '8', 'Iluminación LED Cálida en Resina', 'http://localhost:5001/uploads/mueble_9e5e028dd2.jpeg'),
(70, 2, 'Nogal Parota', '9', 'Repisa Inferior de Madera Sólida', 'http://localhost:5001/uploads/mueble_0af6938e85.jpeg'),
(71, 2, 'Nogal Parota', '8,9', 'Iluminación LED Cálida en Resina + Repisa Inferior de Madera Sólida', 'http://localhost:5001/uploads/mueble_3c4e1c1119.jpeg'),
(72, 2, 'Nogal Oscuro', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_bfc6c53753.jpeg'),
(73, 2, 'Nogal Oscuro', '8', 'Iluminación LED Cálida en Resina', 'http://localhost:5001/uploads/mueble_76be4ce0bc.jpeg'),
(74, 2, 'Nogal Oscuro', '9', 'Repisa Inferior de Madera Sólida', 'http://localhost:5001/uploads/mueble_179d4046ca.jpeg'),
(75, 2, 'Nogal Oscuro', '8,9', 'Iluminación LED Cálida en Resina + Repisa Inferior de Madera Sólida', 'http://localhost:5001/uploads/mueble_b110912334.jpeg'),
(145, 3, 'Madera Natural', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_6c42abef24.jpg'),
(146, 3, 'Madera Natural', '2', 'Jaladeras Metálicas Negro Mate (Set x4)', 'http://localhost:5001/uploads/mueble_78f2509d58.jpeg'),
(147, 3, 'Madera Natural', '3', 'Iluminación LED Cálida con Sensor', 'http://localhost:5001/uploads/mueble_14d7d8d3ee.jpeg'),
(148, 3, 'Madera Natural', '2,3', 'Jaladeras Metálicas Negro Mate (Set x4) + Iluminación LED Cálida con Sensor', 'http://localhost:5001/uploads/mueble_47473231e4.jpeg'),
(149, 3, 'Nogal Parota', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_bac28583d6.jpeg'),
(150, 3, 'Nogal Parota', '2', 'Jaladeras Metálicas Negro Mate (Set x4)', 'http://localhost:5001/uploads/mueble_ec0903fea7.jpeg'),
(151, 3, 'Nogal Parota', '3', 'Iluminación LED Cálida con Sensor', 'http://localhost:5001/uploads/mueble_41cb2cd9fd.jpeg'),
(152, 3, 'Nogal Parota', '2,3', 'Jaladeras Metálicas Negro Mate (Set x4) + Iluminación LED Cálida con Sensor', 'http://localhost:5001/uploads/mueble_96195a6638.jpeg'),
(153, 3, 'Nogal Oscuro', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_a8dcedee92.jpeg'),
(154, 3, 'Nogal Oscuro', '2', 'Jaladeras Metálicas Negro Mate (Set x4)', 'http://localhost:5001/uploads/mueble_62a4e7910f.jpeg'),
(155, 3, 'Nogal Oscuro', '3', 'Iluminación LED Cálida con Sensor', 'http://localhost:5001/uploads/mueble_2c8186f044.jpeg'),
(156, 3, 'Nogal Oscuro', '2,3', 'Jaladeras Metálicas Negro Mate (Set x4) + Iluminación LED Cálida con Sensor', 'http://localhost:5001/uploads/mueble_ecc2e70df6.jpeg'),
(157, 4, 'Madera Natural', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_b404eb13f0.jpg'),
(158, 4, 'Madera Natural', '10', 'Cargador Inalámbrico Empotrado', 'http://localhost:5001/uploads/mueble_0c1d75aadc.jpeg'),
(159, 4, 'Madera Natural', '11', 'Elevador de Monitor en Madera', 'http://localhost:5001/uploads/mueble_508cf75586.jpeg'),
(160, 4, 'Madera Natural', '10,11', 'Cargador Inalámbrico Empotrado + Elevador de Monitor en Madera', 'http://localhost:5001/uploads/mueble_59f3ccd240.jpeg'),
(161, 4, 'Nogal Parota', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_aabd5a9da0.jpeg'),
(162, 4, 'Nogal Parota', '10', 'Cargador Inalámbrico Empotrado', 'http://localhost:5001/uploads/mueble_559b91a105.jpeg'),
(163, 4, 'Nogal Parota', '11', 'Elevador de Monitor en Madera', 'http://localhost:5001/uploads/mueble_8e25f9605b.jpeg'),
(164, 4, 'Nogal Parota', '10,11', 'Cargador Inalámbrico Empotrado + Elevador de Monitor en Madera', 'http://localhost:5001/uploads/mueble_a5372d9662.jpeg'),
(165, 4, 'Nogal Oscuro', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_2bc83fcbc8.jpeg'),
(166, 4, 'Nogal Oscuro', '10', 'Cargador Inalámbrico Empotrado', 'http://localhost:5001/uploads/mueble_f154f72e91.jpeg'),
(167, 4, 'Nogal Oscuro', '11', 'Elevador de Monitor en Madera', 'http://localhost:5001/uploads/mueble_54ac431b3e.jpeg'),
(168, 4, 'Nogal Oscuro', '10,11', 'Cargador Inalámbrico Empotrado + Elevador de Monitor en Madera', 'http://localhost:5001/uploads/mueble_f6c113bfd0.jpeg'),
(196, 5, 'Madera Natural', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_de4e558dee.jpeg'),
(197, 5, 'Madera Natural', '12', 'Cerradura Inteligente Biométrica', 'http://localhost:5001/uploads/mueble_a3580adf95.jpeg'),
(198, 5, 'Madera Natural', '13', 'Inserto de Cristal Esmerilado', 'http://localhost:5001/uploads/mueble_2833def3a6.jpeg'),
(199, 5, 'Madera Natural', '12,13', 'Cerradura Inteligente Biométrica + Inserto de Cristal Esmerilado', 'http://localhost:5001/uploads/mueble_f367955c08.jpeg'),
(200, 5, 'Nogal Parota', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_9123d21bbd.jpg'),
(201, 5, 'Nogal Parota', '12', 'Cerradura Inteligente Biométrica', 'http://localhost:5001/uploads/mueble_9631ce1f4d.jpeg'),
(202, 5, 'Nogal Parota', '13', 'Inserto de Cristal Esmerilado', 'http://localhost:5001/uploads/mueble_a9486d21e1.jpeg'),
(203, 5, 'Nogal Parota', '12,13', 'Cerradura Inteligente Biométrica + Inserto de Cristal Esmerilado', 'http://localhost:5001/uploads/mueble_b99f42e04f.jpeg'),
(204, 5, 'Nogal Oscuro', '', 'Sin accesorios (Base)', 'http://localhost:5001/uploads/mueble_ad9861789e.jpeg'),
(205, 5, 'Nogal Oscuro', '12', 'Cerradura Inteligente Biométrica', 'http://localhost:5001/uploads/mueble_348447a6f0.jpeg'),
(206, 5, 'Nogal Oscuro', '13', 'Inserto de Cristal Esmerilado', 'http://localhost:5001/uploads/mueble_f8f1b6cb16.jpeg'),
(207, 5, 'Nogal Oscuro', '12,13', 'Cerradura Inteligente Biométrica + Inserto de Cristal Esmerilado', 'http://localhost:5001/uploads/mueble_45a84c1ab9.jpeg');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `producto_terminado`
--

CREATE TABLE `producto_terminado` (
  `id_terminado` int NOT NULL,
  `id_detalle` int NOT NULL,
  `id_pedido` int NOT NULL,
  `id_producto` int NOT NULL,
  `cantidad_disponible` int NOT NULL DEFAULT '1',
  `personalizacion_resumen` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `requiere_instalacion` tinyint(1) NOT NULL DEFAULT '0',
  `direccion_entrega` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `estado` enum('Disponible','En Ruta','Entregado') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Disponible',
  `fecha_termino` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_entrega` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `producto_terminado`
--

INSERT INTO `producto_terminado` (`id_terminado`, `id_detalle`, `id_pedido`, `id_producto`, `cantidad_disponible`, `personalizacion_resumen`, `requiere_instalacion`, `direccion_entrega`, `estado`, `fecha_termino`, `fecha_entrega`) VALUES
(1, 4, 103, 5, 1, 'Estándar (100%) • Rojo Cetro', 1, 'Blvd. Campestre #410, León, Gto.', 'Disponible', '2026-11-21 20:30:58', NULL),
(2, 5, 104, 4, 0, 'Estándar (100%) • Madera Natural', 0, 'Blvd. Campestre #410, León, Gto.', 'Entregado', '2026-11-21 20:30:58', '2026-11-20 01:00:00'),
(3, 11, 109, 1, 0, 'A medida (120%) • Madera Natural', 0, '8 de marzo', 'Entregado', '2026-11-27 01:49:02', '2026-11-27 01:50:25');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `proveedores`
--

CREATE TABLE `proveedores` (
  `id_proveedor` int NOT NULL,
  `nombre_empresa` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `contacto` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefono` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `categoria_insumo` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `proveedores`
--

INSERT INTO `proveedores` (`id_proveedor`, `nombre_empresa`, `contacto`, `telefono`, `email`, `categoria_insumo`, `activo`) VALUES
(1, 'Maderas del Bajío S.A.', 'Ing. Marcos Ruiz', '4772223344', 'ventas@maderasbajio.mx', 'Madera Sólida y Tablones', 1),
(2, 'Recubrimientos y Resinas MX', 'Lic. Sofía Díaz', '4775556677', 'pedidos@resinas.mx', 'Barnices, Lacas, Tintes y Epóxicos', 1),
(3, 'Tableros y Herrajes Industriales', 'Jorge Méndez', '4778889900', 'contacto@herrajesind.mx', 'Melamina, Correderas, Cerraduras y LED', 1),
(4, 'Textiles y Ferretería del Centro', 'Elena Vargas', '4773334455', 'ventas@ferreteriacentro.mx', 'Clavos, Pijas, Lijas, Pegamento y Tapicería', 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `receta_proceso_producto`
--

CREATE TABLE `receta_proceso_producto` (
  `id_receta` int NOT NULL,
  `id_producto` int NOT NULL,
  `id_material` int NOT NULL,
  `cantidad_necesaria` decimal(10,2) NOT NULL,
  `escala_con_tamano` tinyint(1) NOT NULL DEFAULT '1',
  `orden_fase` int NOT NULL DEFAULT '1',
  `id_rol_responsable` int NOT NULL DEFAULT '6',
  `instruccion_tecnica` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `receta_proceso_producto`
--

INSERT INTO `receta_proceso_producto` (`id_receta`, `id_producto`, `id_material`, `cantidad_necesaria`, `escala_con_tamano`, `orden_fase`, `id_rol_responsable`, `instruccion_tecnica`) VALUES
(1, 1, 1, 1.50, 1, 1, 6, 'Corte, torneado de patas y ensamble de estructura'),
(2, 1, 7, 24.00, 1, 1, 6, 'Fijación de refuerzos internos con clavo de 2\"'),
(3, 1, 9, 0.25, 1, 1, 6, 'Encolado de espigas con pegamento PVA'),
(4, 1, 14, 3.00, 1, 2, 7, 'Lijado progresivo de superficie'),
(5, 1, 15, 0.20, 1, 2, 7, 'Aplicación de tinte entonador según color elegido'),
(6, 1, 5, 0.40, 1, 2, 7, 'Dos manos de laca poliuretano mate'),
(7, 2, 2, 1.50, 1, 1, 6, 'Cepillado, canteado y preparación de tablón de parota'),
(8, 2, 8, 20.00, 1, 1, 6, 'Anclaje de patas y bastidor con pijas de 1.5\"'),
(9, 2, 3, 3.50, 1, 2, 7, 'Vaciado de resina epóxica cristal y curado 24h'),
(10, 2, 14, 6.00, 1, 2, 7, 'Lijado fino y pulido espejo'),
(11, 2, 5, 0.80, 1, 2, 7, 'Sellado protector mate'),
(12, 3, 4, 3.00, 1, 1, 6, 'Corte optimizado de hojas de melamina 16mm'),
(13, 3, 13, 18.00, 1, 1, 6, 'Enchapado de cantos con tapacanto PVC'),
(14, 3, 8, 90.00, 1, 1, 6, 'Armado estructural con pijas de 1.5\"'),
(15, 3, 6, 4.00, 1, 2, 8, 'Instalación de correderas telescópicas y bisagras'),
(16, 3, 17, 6.00, 0, 2, 8, 'Colocación de jaladeras en puertas y cajones'),
(17, 4, 1, 2.00, 1, 1, 6, 'Armado de cubierta sólida y cajonera lateral'),
(18, 4, 8, 45.00, 1, 1, 6, 'Ensamble de bastidor con pijas para madera'),
(19, 4, 9, 0.40, 1, 1, 6, 'Encolado de cubierta y ensambles'),
(20, 4, 6, 3.00, 0, 1, 6, 'Instalación de 3 juegos de correderas en cajones'),
(21, 4, 14, 4.00, 1, 2, 7, 'Lijado fino de cubierta'),
(22, 4, 5, 0.75, 1, 2, 7, 'Aplicación de laca poliuretano mate'),
(23, 5, 2, 2.50, 1, 1, 6, 'Machihembrado, prensado y marco perimetral'),
(24, 5, 9, 0.60, 1, 1, 6, 'Prensado estructural con PVA'),
(25, 5, 7, 35.00, 1, 1, 6, 'Fijación de molduras decorativas'),
(26, 5, 14, 5.00, 1, 2, 7, 'Asentado y lijado fino'),
(27, 5, 15, 0.50, 1, 2, 7, 'Entintado al tono solicitado'),
(28, 5, 12, 1.20, 1, 2, 7, 'Aplicación de sellador UV para intemperie'),
(29, 5, 16, 1.00, 0, 2, 8, 'Instalación de chapa y cerradura residencial');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `roles`
--

CREATE TABLE `roles` (
  `id_rol` int NOT NULL,
  `nombre_rol` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `roles`
--

INSERT INTO `roles` (`id_rol`, `nombre_rol`, `descripcion`) VALUES
(1, 'Administrador', 'Control total, KPIs y alta de muebles, proveedores e insumos'),
(2, 'Almacen', 'Validación de insumos, requisiciones a compras y liberación a producción'),
(3, 'Ventas', 'Seguimiento de pedidos, ventas en físico, reseñas y catálogo'),
(4, 'Compras', 'Alta de proveedores/insumos y surtido de peticiones de almacén'),
(5, 'Cliente', 'Catálogo, personalizador, carrito, rastreo en tiempo real y reseñas'),
(6, 'Carpintero', 'Producción: corte, ensamble, mermas y solicitudes de material extra'),
(7, 'Barnizador', 'Producción: tinte, laca, sellador, resina epóxica y acabados'),
(8, 'Instalador', 'Armado y montaje en domicilio'),
(9, 'Logistica', 'Producto terminado, rutas, entregas e instalaciones');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `solicitudes_material_extra`
--

CREATE TABLE `solicitudes_material_extra` (
  `id_solicitud` int NOT NULL,
  `id_detalle` int NOT NULL,
  `id_pedido` int NOT NULL,
  `id_material` int NOT NULL,
  `id_usuario_solicita` int NOT NULL,
  `cantidad_solicitada` decimal(10,2) NOT NULL,
  `motivo` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `etapa_proceso` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `estado` enum('Pendiente','Aceptada','Rechazada') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'Pendiente',
  `id_usuario_almacen` int DEFAULT NULL,
  `fecha_solicitud` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_respuesta` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id_usuario` int NOT NULL,
  `nombre` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefono` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `direccion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `id_rol` int NOT NULL,
  `activo` tinyint(1) DEFAULT '1',
  `fecha_registro` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id_usuario`, `nombre`, `email`, `password_hash`, `telefono`, `direccion`, `id_rol`, `activo`, `fecha_registro`) VALUES
(1, 'Admin General', 'admin@atelier.com', 'admin123', '4771000001', 'Taller Central León', 1, 1, '2026-11-21 20:30:58'),
(2, 'Carlos Almacén', 'almacen@atelier.com', '123456', '4771000002', 'Bodega 1', 2, 1, '2026-11-21 20:30:58'),
(3, 'Laura Ventas', 'ventas@atelier.com', '123456', '4771000003', 'Oficina Comercial', 3, 1, '2026-11-21 20:30:58'),
(4, 'Roberto Compras', 'compras@atelier.com', '123456', '4771000004', 'Oficina Compras', 4, 1, '2026-11-21 20:30:58'),
(5, 'Ana Cliente', 'cliente@gmail.com', '123456', '4771000005', 'Blvd. Campestre #410, León, Gto.', 5, 1, '2026-11-21 20:30:58'),
(6, 'José Carpintero', 'carpintero@atelier.com', '123456', '4771000006', 'Área Corte y Armado', 6, 1, '2026-11-21 20:30:58'),
(7, 'Miguel Barnizador', 'barniz@atelier.com', '123456', '4771000007', 'Cabina de Acabados', 7, 1, '2026-11-21 20:30:58'),
(8, 'Pedro Instalador', 'instalador@atelier.com', '123456', '4771000008', 'Unidad Móvil 1', 8, 1, '2026-11-21 20:30:58'),
(9, 'Luis Logística', 'logistica@atelier.com', '123456', '4771000009', 'Patio Maniobras', 9, 1, '2026-11-21 20:30:58'),
(10, 'Romote', 'romo@atelier.com', '12345', '4771234567', 'Carpintero', 6, 1, '2026-11-21 20:30:58'),
(12, 'Kevin', 'kevin@atelier.com', '123456', '4772536984', 'Logística', 9, 1, '2026-11-21 20:30:58'),
(13, 'yao', 'yao@gmail.com', '1234', '47788888888', '8 de marzo', 5, 1, '2026-11-27 01:24:26');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `accesorios_catalogo`
--
ALTER TABLE `accesorios_catalogo`
  ADD PRIMARY KEY (`id_accesorio`),
  ADD KEY `id_material` (`id_material`);

--
-- Indices de la tabla `compras_insumos`
--
ALTER TABLE `compras_insumos`
  ADD PRIMARY KEY (`id_compra`),
  ADD KEY `id_pedido` (`id_pedido`),
  ADD KEY `id_proveedor` (`id_proveedor`),
  ADD KEY `id_material` (`id_material`),
  ADD KEY `id_usuario_solicita` (`id_usuario_solicita`);

--
-- Indices de la tabla `detalle_orden_produccion`
--
ALTER TABLE `detalle_orden_produccion`
  ADD PRIMARY KEY (`id_detalle`),
  ADD KEY `id_pedido` (`id_pedido`),
  ADD KEY `id_producto` (`id_producto`),
  ADD KEY `id_operario_asignado` (`id_operario_asignado`);

--
-- Indices de la tabla `logistica_instalacion`
--
ALTER TABLE `logistica_instalacion`
  ADD PRIMARY KEY (`id_envio`),
  ADD KEY `id_pedido` (`id_pedido`),
  ADD KEY `id_chofer` (`id_chofer`),
  ADD KEY `id_instalador` (`id_instalador`);

--
-- Indices de la tabla `materia_prima`
--
ALTER TABLE `materia_prima`
  ADD PRIMARY KEY (`id_material`),
  ADD KEY `id_proveedor` (`id_proveedor`);

--
-- Indices de la tabla `mensajes_contacto`
--
ALTER TABLE `mensajes_contacto`
  ADD PRIMARY KEY (`id_mensaje`),
  ADD KEY `id_usuario_responde` (`id_usuario_responde`);

--
-- Indices de la tabla `mermas_produccion`
--
ALTER TABLE `mermas_produccion`
  ADD PRIMARY KEY (`id_merma`),
  ADD KEY `id_detalle` (`id_detalle`),
  ADD KEY `id_pedido` (`id_pedido`),
  ADD KEY `id_material` (`id_material`),
  ADD KEY `id_usuario_reporta` (`id_usuario_reporta`);

--
-- Indices de la tabla `pedidos`
--
ALTER TABLE `pedidos`
  ADD PRIMARY KEY (`id_pedido`),
  ADD KEY `id_cliente` (`id_cliente`),
  ADD KEY `id_vendedor` (`id_vendedor`);

--
-- Indices de la tabla `produccion_etapas`
--
ALTER TABLE `produccion_etapas`
  ADD PRIMARY KEY (`id_etapa`),
  ADD UNIQUE KEY `uq_detalle_etapa` (`id_detalle`,`etapa`);

--
-- Indices de la tabla `productos`
--
ALTER TABLE `productos`
  ADD PRIMARY KEY (`id_producto`);

--
-- Indices de la tabla `producto_accesorios`
--
ALTER TABLE `producto_accesorios`
  ADD PRIMARY KEY (`id_prod_acc`),
  ADD UNIQUE KEY `uq_prod_acc` (`id_producto`,`id_accesorio`);

--
-- Indices de la tabla `producto_colores`
--
ALTER TABLE `producto_colores`
  ADD PRIMARY KEY (`id_prod_color`),
  ADD UNIQUE KEY `uq_prod_color` (`id_producto`,`nombre_color`);

--
-- Indices de la tabla `producto_imagenes_combinaciones`
--
ALTER TABLE `producto_imagenes_combinaciones`
  ADD PRIMARY KEY (`id_combinacion`),
  ADD UNIQUE KEY `uq_prod_comb` (`id_producto`,`color_nombre`,`accesorios_clave`);

--
-- Indices de la tabla `producto_terminado`
--
ALTER TABLE `producto_terminado`
  ADD PRIMARY KEY (`id_terminado`),
  ADD KEY `id_detalle` (`id_detalle`),
  ADD KEY `id_pedido` (`id_pedido`),
  ADD KEY `id_producto` (`id_producto`);

--
-- Indices de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  ADD PRIMARY KEY (`id_proveedor`);

--
-- Indices de la tabla `receta_proceso_producto`
--
ALTER TABLE `receta_proceso_producto`
  ADD PRIMARY KEY (`id_receta`),
  ADD KEY `id_producto` (`id_producto`),
  ADD KEY `id_material` (`id_material`),
  ADD KEY `id_rol_responsable` (`id_rol_responsable`);

--
-- Indices de la tabla `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id_rol`),
  ADD UNIQUE KEY `nombre_rol` (`nombre_rol`);

--
-- Indices de la tabla `solicitudes_material_extra`
--
ALTER TABLE `solicitudes_material_extra`
  ADD PRIMARY KEY (`id_solicitud`),
  ADD KEY `id_detalle` (`id_detalle`),
  ADD KEY `id_pedido` (`id_pedido`),
  ADD KEY `id_material` (`id_material`),
  ADD KEY `id_usuario_solicita` (`id_usuario_solicita`),
  ADD KEY `id_usuario_almacen` (`id_usuario_almacen`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id_usuario`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `id_rol` (`id_rol`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `accesorios_catalogo`
--
ALTER TABLE `accesorios_catalogo`
  MODIFY `id_accesorio` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT de la tabla `compras_insumos`
--
ALTER TABLE `compras_insumos`
  MODIFY `id_compra` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `detalle_orden_produccion`
--
ALTER TABLE `detalle_orden_produccion`
  MODIFY `id_detalle` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT de la tabla `logistica_instalacion`
--
ALTER TABLE `logistica_instalacion`
  MODIFY `id_envio` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `materia_prima`
--
ALTER TABLE `materia_prima`
  MODIFY `id_material` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT de la tabla `mensajes_contacto`
--
ALTER TABLE `mensajes_contacto`
  MODIFY `id_mensaje` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=25;

--
-- AUTO_INCREMENT de la tabla `mermas_produccion`
--
ALTER TABLE `mermas_produccion`
  MODIFY `id_merma` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `pedidos`
--
ALTER TABLE `pedidos`
  MODIFY `id_pedido` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=112;

--
-- AUTO_INCREMENT de la tabla `produccion_etapas`
--
ALTER TABLE `produccion_etapas`
  MODIFY `id_etapa` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `productos`
--
ALTER TABLE `productos`
  MODIFY `id_producto` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `producto_accesorios`
--
ALTER TABLE `producto_accesorios`
  MODIFY `id_prod_acc` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT de la tabla `producto_colores`
--
ALTER TABLE `producto_colores`
  MODIFY `id_prod_color` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=79;

--
-- AUTO_INCREMENT de la tabla `producto_imagenes_combinaciones`
--
ALTER TABLE `producto_imagenes_combinaciones`
  MODIFY `id_combinacion` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=208;

--
-- AUTO_INCREMENT de la tabla `producto_terminado`
--
ALTER TABLE `producto_terminado`
  MODIFY `id_terminado` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  MODIFY `id_proveedor` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `receta_proceso_producto`
--
ALTER TABLE `receta_proceso_producto`
  MODIFY `id_receta` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=30;

--
-- AUTO_INCREMENT de la tabla `roles`
--
ALTER TABLE `roles`
  MODIFY `id_rol` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de la tabla `solicitudes_material_extra`
--
ALTER TABLE `solicitudes_material_extra`
  MODIFY `id_solicitud` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id_usuario` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `accesorios_catalogo`
--
ALTER TABLE `accesorios_catalogo`
  ADD CONSTRAINT `accesorios_catalogo_ibfk_1` FOREIGN KEY (`id_material`) REFERENCES `materia_prima` (`id_material`) ON DELETE SET NULL;

--
-- Filtros para la tabla `compras_insumos`
--
ALTER TABLE `compras_insumos`
  ADD CONSTRAINT `compras_insumos_ibfk_1` FOREIGN KEY (`id_proveedor`) REFERENCES `proveedores` (`id_proveedor`),
  ADD CONSTRAINT `compras_insumos_ibfk_2` FOREIGN KEY (`id_material`) REFERENCES `materia_prima` (`id_material`),
  ADD CONSTRAINT `compras_insumos_ibfk_3` FOREIGN KEY (`id_usuario_solicita`) REFERENCES `usuarios` (`id_usuario`),
  ADD CONSTRAINT `compras_insumos_ibfk_4` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE SET NULL;

--
-- Filtros para la tabla `detalle_orden_produccion`
--
ALTER TABLE `detalle_orden_produccion`
  ADD CONSTRAINT `detalle_orden_produccion_ibfk_1` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE CASCADE,
  ADD CONSTRAINT `detalle_orden_produccion_ibfk_2` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`),
  ADD CONSTRAINT `detalle_orden_produccion_ibfk_3` FOREIGN KEY (`id_operario_asignado`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL;

--
-- Filtros para la tabla `logistica_instalacion`
--
ALTER TABLE `logistica_instalacion`
  ADD CONSTRAINT `logistica_instalacion_ibfk_1` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE CASCADE,
  ADD CONSTRAINT `logistica_instalacion_ibfk_2` FOREIGN KEY (`id_chofer`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL,
  ADD CONSTRAINT `logistica_instalacion_ibfk_3` FOREIGN KEY (`id_instalador`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL;

--
-- Filtros para la tabla `materia_prima`
--
ALTER TABLE `materia_prima`
  ADD CONSTRAINT `materia_prima_ibfk_1` FOREIGN KEY (`id_proveedor`) REFERENCES `proveedores` (`id_proveedor`) ON DELETE SET NULL;

--
-- Filtros para la tabla `mensajes_contacto`
--
ALTER TABLE `mensajes_contacto`
  ADD CONSTRAINT `mensajes_contacto_ibfk_1` FOREIGN KEY (`id_usuario_responde`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL;

--
-- Filtros para la tabla `mermas_produccion`
--
ALTER TABLE `mermas_produccion`
  ADD CONSTRAINT `mermas_produccion_ibfk_1` FOREIGN KEY (`id_detalle`) REFERENCES `detalle_orden_produccion` (`id_detalle`) ON DELETE CASCADE,
  ADD CONSTRAINT `mermas_produccion_ibfk_2` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE CASCADE,
  ADD CONSTRAINT `mermas_produccion_ibfk_3` FOREIGN KEY (`id_material`) REFERENCES `materia_prima` (`id_material`),
  ADD CONSTRAINT `mermas_produccion_ibfk_4` FOREIGN KEY (`id_usuario_reporta`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL;

--
-- Filtros para la tabla `pedidos`
--
ALTER TABLE `pedidos`
  ADD CONSTRAINT `pedidos_ibfk_1` FOREIGN KEY (`id_cliente`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL,
  ADD CONSTRAINT `pedidos_ibfk_2` FOREIGN KEY (`id_vendedor`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL;

--
-- Filtros para la tabla `producto_terminado`
--
ALTER TABLE `producto_terminado`
  ADD CONSTRAINT `producto_terminado_ibfk_1` FOREIGN KEY (`id_detalle`) REFERENCES `detalle_orden_produccion` (`id_detalle`) ON DELETE CASCADE,
  ADD CONSTRAINT `producto_terminado_ibfk_2` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE CASCADE,
  ADD CONSTRAINT `producto_terminado_ibfk_3` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`);

--
-- Filtros para la tabla `receta_proceso_producto`
--
ALTER TABLE `receta_proceso_producto`
  ADD CONSTRAINT `receta_proceso_producto_ibfk_1` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`) ON DELETE CASCADE,
  ADD CONSTRAINT `receta_proceso_producto_ibfk_2` FOREIGN KEY (`id_material`) REFERENCES `materia_prima` (`id_material`),
  ADD CONSTRAINT `receta_proceso_producto_ibfk_3` FOREIGN KEY (`id_rol_responsable`) REFERENCES `roles` (`id_rol`);

--
-- Filtros para la tabla `solicitudes_material_extra`
--
ALTER TABLE `solicitudes_material_extra`
  ADD CONSTRAINT `solicitudes_extra_ibfk_1` FOREIGN KEY (`id_detalle`) REFERENCES `detalle_orden_produccion` (`id_detalle`) ON DELETE CASCADE,
  ADD CONSTRAINT `solicitudes_extra_ibfk_2` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE CASCADE,
  ADD CONSTRAINT `solicitudes_extra_ibfk_3` FOREIGN KEY (`id_material`) REFERENCES `materia_prima` (`id_material`),
  ADD CONSTRAINT `solicitudes_extra_ibfk_4` FOREIGN KEY (`id_usuario_solicita`) REFERENCES `usuarios` (`id_usuario`),
  ADD CONSTRAINT `solicitudes_extra_ibfk_5` FOREIGN KEY (`id_usuario_almacen`) REFERENCES `usuarios` (`id_usuario`) ON DELETE SET NULL;

--
-- Filtros para la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD CONSTRAINT `usuarios_ibfk_1` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
