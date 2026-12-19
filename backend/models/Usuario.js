const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { validarPerfil } = require('../utils/validacion');

class Usuario {
  static async crear(nombre, email, password, rol = 'cliente', telefono = null, empresa = null) {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const query = `
      INSERT INTO usuarios (nombre, email, password, rol, telefono, empresa)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, nombre, email, rol, telefono, empresa, creado_en
    `;
    
    const values = [nombre, email, hashedPassword, rol, telefono, empresa];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async obtenerPorEmail(email) {
    const query = 'SELECT * FROM usuarios WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  static async obtenerPorId(id) {
    const query = 'SELECT id, nombre, email, rol, telefono, empresa, creado_en FROM usuarios WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async listar() {
    const query = 'SELECT id, nombre, email, rol, telefono, empresa, creado_en FROM usuarios ORDER BY creado_en DESC';
    const result = await pool.query(query);
    return result.rows;
  }

  static async actualizar(id, datos) {
    const entradas = Object.entries(validarPerfil(datos));
    const campos = [];
    const valores = [];
    for (const [campo, valor] of entradas) {
      valores.push(campo === 'password' ? await bcrypt.hash(valor, 10) : valor);
      campos.push(`${campo} = $${valores.length}`);
    }
    valores.push(id);
    const query = `
      UPDATE usuarios SET ${campos.join(', ')}
      WHERE id = $${valores.length}
      RETURNING id, nombre, email, rol, telefono, empresa, actualizado_en
    `;
    const resultado = await pool.query(query, valores);
    return resultado.rows[0];
  }

  static async eliminar(id) {
    const query = 'DELETE FROM usuarios WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async verificarPassword(password, hashedPassword) {
    return await bcrypt.compare(password, hashedPassword);
  }
}

module.exports = Usuario;