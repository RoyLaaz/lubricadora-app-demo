const pool = require('../config/database');
const bcrypt = require('bcryptjs');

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
    const campos = [];
    const valores = [];
    let contador = 1;

    Object.keys(datos).forEach(key => {
      if (datos[key] !== undefined && key !== 'password') {
        campos.push(`${key} = $${contador}`);
        valores.push(datos[key]);
        contador++;
      }
    });

    if (datos.password) {
      const hashedPassword = await bcrypt.hash(datos.password, 10);
      campos.push(`password = $${contador}`);
      valores.push(hashedPassword);
      contador++;
    }

    valores.push(id);
    
    const query = `
      UPDATE usuarios 
      SET ${campos.join(', ')}
      WHERE id = $${contador}
      RETURNING id, nombre, email, rol, telefono, empresa, actualizado_en
    `;
    
    const result = await pool.query(query, valores);
    return result.rows[0];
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