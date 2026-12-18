const pool = require('../config/database');
const Producto = require('./Producto');

class Cotizacion {
  static async crear(datos, items) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const { usuario_id, nombre_cliente, email_cliente, telefono_cliente, empresa_cliente, notas } = datos;

      // Crear la cotización
      const queryCotizacion = `
        INSERT INTO cotizaciones (usuario_id, nombre_cliente, email_cliente, telefono_cliente, empresa_cliente, notas)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;

      const valuesCotizacion = [
        usuario_id || null, 
        nombre_cliente, 
        email_cliente, 
        telefono_cliente || null, 
        empresa_cliente || null, 
        notas || null
      ];

      const resultCotizacion = await client.query(queryCotizacion, valuesCotizacion);
      const cotizacion = resultCotizacion.rows[0];

      // Insertar items de la cotización
      const itemsCreados = [];
      const productosProcesados = new Set();

      for (const item of items) {
        const productoId = item?.producto_id;
        const cantidad = item?.cantidad;

        // Validar identificador y cantidad
        if (
          !Number.isInteger(productoId) ||
          productoId <= 0 ||
          productoId > 2147483647 ||
          !Number.isInteger(cantidad) ||
          cantidad <= 0 ||
          cantidad > 999
        ) {
          const error = new Error(
            'Producto o cantidad inválidos'
          );
          error.statusCode = 400;
          throw error;
        }

        // Evitar productos duplicados
        if (productosProcesados.has(productoId)) {
          const error = new Error(
            'La cotización contiene productos duplicados'
          );
          error.statusCode = 400;
          throw error;
        }

        productosProcesados.add(productoId);

        // Obtener el precio directamente desde PostgreSQL
        const queryItem = `
          INSERT INTO cotizacion_items (
            cotizacion_id,
            producto_id,
            cantidad,
            precio_unitario,
            subtotal
          )
          SELECT
            $1,
            p.id,
            $3::integer,
            p.precio,
            p.precio * $3::integer
          FROM productos p
          WHERE p.id = $2
            AND p.activo = true
            AND p.precio IS NOT NULL
            AND p.precio >= 0
          RETURNING *
        `;

        const resultItem = await client.query(
          queryItem,
          [cotizacion.id, productoId, cantidad]
        );

        if (resultItem.rowCount === 0) {
          const error = new Error(
            'El producto no está disponible para cotización'
          );
          error.statusCode = 409;
          throw error;
        }

        itemsCreados.push(resultItem.rows[0]);
      }

      // Calcular y actualizar el total desde PostgreSQL
      const resultTotal = await client.query(
        `
          UPDATE cotizaciones
          SET total = (
            SELECT COALESCE(SUM(subtotal), 0)
            FROM cotizacion_items
            WHERE cotizacion_id = $1
          )
          WHERE id = $1
          RETURNING *
        `,
        [cotizacion.id]
      );

      await client.query('COMMIT');

      return {
        ...resultTotal.rows[0],
        items: itemsCreados
      };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async obtenerPorId(id) {
    const queryCotizacion = 'SELECT * FROM cotizaciones WHERE id = $1';
    const resultCotizacion = await pool.query(queryCotizacion, [id]);
    
    if (resultCotizacion.rows.length === 0) {
      return null;
    }

    const cotizacion = resultCotizacion.rows[0];

    const queryItems = `
      SELECT ci.*, p.nombre as producto_nombre, p.tipo as producto_tipo, p.marca as producto_marca
      FROM cotizacion_items ci
      JOIN productos p ON ci.producto_id = p.id
      WHERE ci.cotizacion_id = $1
    `;
    const resultItems = await pool.query(queryItems, [id]);

    return {
      ...cotizacion,
      items: resultItems.rows
    };
  }

  static async listar(filtros = {}) {
    let query = `
      SELECT c.*, u.nombre as usuario_nombre, u.email as usuario_email
      FROM cotizaciones c
      LEFT JOIN usuarios u ON c.usuario_id = u.id
      WHERE 1=1
    `;
    const valores = [];
    let contador = 1;

    if (filtros.estado) {
      query += ` AND c.estado = $${contador}`;
      valores.push(filtros.estado);
      contador++;
    }

    if (filtros.usuario_id) {
      query += ` AND c.usuario_id = $${contador}`;
      valores.push(filtros.usuario_id);
      contador++;
    }

    if (filtros.fecha_desde) {
      query += ` AND c.creado_en >= $${contador}`;
      valores.push(filtros.fecha_desde);
      contador++;
    }

    if (filtros.fecha_hasta) {
      query += ` AND c.creado_en <= $${contador}`;
      valores.push(filtros.fecha_hasta);
      contador++;
    }

    query += ' ORDER BY c.creado_en DESC';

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

  static async actualizarEstado(id, nuevoEstado, usuarioModificadorId, comentario = null) {
    const estadosValidos = [
      'pendiente',
      'en_proceso',
      'cotizado',
      'pagado',
      'rechazado'
    ];

    if (!estadosValidos.includes(nuevoEstado)) {
      const error = new Error('Estado de cotización inválido');
      error.statusCode = 400;
      throw error;
    }

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // 1. Bloquear la cotización durante la transacción
      const resultadoEstado = await client.query(
        `SELECT estado
        FROM cotizaciones
        WHERE id = $1
        FOR UPDATE`,
        [id]
      );

      if (resultadoEstado.rowCount === 0) {
        const error = new Error('Cotización no encontrada');
        error.statusCode = 404;
        throw error;
      }

      const estadoAnterior = resultadoEstado.rows[0].estado;

      // 2. Evitar repetir el mismo estado
      if (estadoAnterior === nuevoEstado) {
        const error = new Error(
          'La cotización ya se encuentra en ese estado'
        );
        error.statusCode = 409;
        throw error;
      }

      // 3. Impedir modificar una cotización ya pagada
      if (estadoAnterior === 'pagado') {
        const error = new Error(
          'Una cotización pagada no puede cambiar de estado'
        );
        error.statusCode = 409;
        throw error;
      }

      // 4. Descontar inventario únicamente al marcar como pagada
      if (nuevoEstado === 'pagado') {
        const resultadoItems = await client.query(
          `SELECT producto_id, cantidad
          FROM cotizacion_items
          WHERE cotizacion_id = $1
          ORDER BY producto_id, id`,
          [id]
        );

        if (resultadoItems.rowCount === 0) {
          const error = new Error(
            'La cotización no contiene productos'
          );
          error.statusCode = 409;
          throw error;
        }

        for (const item of resultadoItems.rows) {
          await Producto.descontarStock(
            item.producto_id,
            item.cantidad,
            client
          );
        }
      }

      // 5. Actualizar el estado
      const resultadoActualizar = await client.query(
        `UPDATE cotizaciones
        SET estado = $1
        WHERE id = $2
        RETURNING *`,
        [nuevoEstado, id]
      );

      // 6. Registrar el cambio en el historial
      await client.query(
        `INSERT INTO historial_cotizaciones (
          cotizacion_id,
          estado_anterior,
          estado_nuevo,
          usuario_modificador_id,
          comentario
        )
        VALUES ($1, $2, $3, $4, $5)`,
        [
          id,
          estadoAnterior,
          nuevoEstado,
          usuarioModificadorId,
          comentario
        ]
      );

      // 7. Confirmar todas las operaciones
      await client.query('COMMIT');

      return resultadoActualizar.rows[0];

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;

    } finally {
      client.release();
    }
  }

  static async obtenerEstadisticas() {
    const query = `
      SELECT 
        COUNT(*) as total_cotizaciones,
        COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as pendientes,
        COUNT(CASE WHEN estado = 'en_proceso' THEN 1 END) as en_proceso,
        COUNT(CASE WHEN estado = 'cotizado' THEN 1 END) as cotizados,
        COUNT(CASE WHEN estado = 'rechazado' THEN 1 END) as rechazados,
        COALESCE(SUM(total), 0) as valor_total,
        COALESCE(AVG(total), 0) as valor_promedio
      FROM cotizaciones
    `;
    const result = await pool.query(query);
    return result.rows[0];
  }

  static async obtenerCotizacionesPorMes(año) {
    const query = `
      SELECT 
        EXTRACT(MONTH FROM creado_en) as mes,
        COUNT(*) as cantidad,
        COALESCE(SUM(total), 0) as total_ventas
      FROM cotizaciones
      WHERE EXTRACT(YEAR FROM creado_en) = $1
      GROUP BY mes
      ORDER BY mes
    `;
    const result = await pool.query(query, [año]);
    return result.rows;
  }

  static async obtenerProductosMasCotizados(limite = 10) {
    const query = `
      SELECT 
        p.id,
        p.nombre,
        p.tipo,
        p.marca,
        COUNT(ci.id) as veces_cotizado,
        SUM(ci.cantidad) as cantidad_total
      FROM productos p
      JOIN cotizacion_items ci ON p.id = ci.producto_id
      GROUP BY p.id, p.nombre, p.tipo, p.marca
      ORDER BY veces_cotizado DESC
      LIMIT $1
    `;
    const result = await pool.query(query, [limite]);
    return result.rows;
  }

  static async eliminar(id) {
    const query = `
      DELETE FROM cotizaciones
      WHERE id = $1
        AND estado <> 'pagado'
      RETURNING *
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = Cotizacion;