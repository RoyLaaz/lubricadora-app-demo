const pool = require('../config/database');
const { validarProducto } = require('../utils/validacion');
const { ErrorSolicitud } = require('../utils/errores');

class Producto {
  static async crear(datos) {
    datos = validarProducto(datos);
    const {
      nombre, descripcion, tipo, marca, precio, stock, imagen_url,
      viscosidad, tipo_aceite, tipo_filtro, compatibilidad,
      tipo_aditivo, aplicacion
    } = datos;

    const query = `
      INSERT INTO productos (
        nombre, descripcion, tipo, marca, precio, stock, imagen_url,
        viscosidad, tipo_aceite, tipo_filtro, compatibilidad,
        tipo_aditivo, aplicacion
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;

    const values = [
      nombre, descripcion, tipo, marca, precio || 0, stock || 0, imagen_url || null,
      viscosidad || null, tipo_aceite || null, tipo_filtro || null, 
      compatibilidad || null, tipo_aditivo || null, aplicacion || null
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async obtenerPorId(id) {
    const query = 'SELECT * FROM productos WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async listar(filtros = {}) {
    let query = 'SELECT * FROM productos WHERE activo = true';
    const valores = [];
    let contador = 1;

    if (filtros.tipo) {
      query += ` AND tipo = $${contador}`;
      valores.push(filtros.tipo);
      contador++;
    }

    if (filtros.marca) {
      query += ` AND marca ILIKE $${contador}`;
      valores.push(`%${filtros.marca}%`);
      contador++;
    }

    if (filtros.viscosidad) {
      query += ` AND viscosidad = $${contador}`;
      valores.push(filtros.viscosidad);
      contador++;
    }

    if (filtros.tipo_aceite) {
      query += ` AND tipo_aceite = $${contador}`;
      valores.push(filtros.tipo_aceite);
      contador++;
    }

    if (filtros.busqueda) {
      query += ` AND (
        nombre ILIKE $${contador}
        OR descripcion ILIKE $${contador}
        OR marca ILIKE $${contador}
        OR viscosidad ILIKE $${contador}
      )`;

      valores.push(`%${filtros.busqueda}%`);
      contador++;
    }

    if (filtros.precio_min !== undefined) {
      query += ` AND precio >= $${contador}`;
      valores.push(filtros.precio_min);
      contador++;
    }

    if (filtros.precio_max !== undefined) {
      query += ` AND precio <= $${contador}`;
      valores.push(filtros.precio_max);
      contador++;
    }

    query += ' ORDER BY creado_en DESC';

    if (filtros.limite) {
      query += ` LIMIT $${contador}`;
      valores.push(filtros.limite);
      contador++;
    }

    if (filtros.offset) {
      query += ` OFFSET $${contador}`;
      valores.push(filtros.offset);
    }

    const result = await pool.query(query, valores);
    return result.rows;
  }

  static async actualizar(id, datos) {
    const entradas = Object.entries(validarProducto(datos, true));
    const campos = entradas.map(([campo], i) => `${campo} = $${i + 1}`);
    const valores = entradas.map(([, valor]) => valor);
    valores.push(id);
    const query = `
      UPDATE productos
      SET ${campos.join(', ')}
      WHERE id = $${valores.length}
      RETURNING *
    `;
    const resultado = await pool.query(query, valores);
    return resultado.rows[0];
  }

  static async eliminar(id) {
    const query = 'UPDATE productos SET activo = false WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async contarPorTipo() {
    const query = `
      SELECT tipo, COUNT(*) as cantidad
      FROM productos
      WHERE activo = true
      GROUP BY tipo
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async obtenerMarcas() {
    const query = `
      SELECT DISTINCT marca
      FROM productos
      WHERE activo = true AND marca IS NOT NULL
      ORDER BY marca
    `;
    const result = await pool.query(query);
    return result.rows.map(row => row.marca);
  }

  static async obtenerViscosidades() {
    const query = `
      SELECT DISTINCT viscosidad
      FROM productos
      WHERE activo = true AND viscosidad IS NOT NULL
      ORDER BY viscosidad
    `;
    const result = await pool.query(query);
    return result.rows.map(row => row.viscosidad);
  }

  static async descontarStock(producto_id, cantidad, client) {
    const cantidadNumerica = Number(cantidad);

    // Validar que exista una conexión transaccional
    if (!client) {
      throw new Error('Se requiere una conexión transaccional');
    }

    // Validar la cantidad
    if (
      !Number.isInteger(cantidadNumerica) ||
      cantidadNumerica <= 0 ||
      cantidadNumerica > 2147483647
    ) {
      throw new ErrorSolicitud(400, 'Cantidad de producto inválida');
    }

    // Descontar únicamente si existe stock suficiente
    const resultado = await client.query(
      `UPDATE productos
      SET stock = stock - $1
      WHERE id = $2
        AND activo = true
        AND stock >= $1
      RETURNING id, stock`,
      [cantidadNumerica, producto_id]
    );

    if (resultado.rowCount === 0) {
      throw new ErrorSolicitud(409, 'Producto no disponible o stock insuficiente');
    }

    return resultado.rows[0];
  }


}

module.exports = Producto;