const Usuario = require('../models/Usuario');
const { generarToken } = require('../middleware/auth');

// Registro de usuario
const registrar = async (req, res) => {
  try {
    const { nombre, email, password, telefono, empresa } = req.body;

    // Validaciones básicas
    if (!nombre || !email || !password) {
      return res.status(400).json({ 
        error: 'Datos incompletos',
        mensaje: 'Nombre, email y contraseña son requeridos' 
      });
    }

    // Verificar si el email ya existe
    const usuarioExistente = await Usuario.obtenerPorEmail(email);
    if (usuarioExistente) {
      return res.status(409).json({ 
        error: 'Email ya registrado',
        mensaje: 'Ya existe una cuenta con este email' 
      });
    }

    // Crear usuario (por defecto es cliente)
    const nuevoUsuario = await Usuario.crear(nombre, email, password, 'cliente', telefono, empresa);
    
    // Generar token
    const token = generarToken(nuevoUsuario);

    res.status(201).json({
      mensaje: 'Usuario registrado exitosamente',
      usuario: {
        id: nuevoUsuario.id,
        nombre: nuevoUsuario.nombre,
        email: nuevoUsuario.email,
        rol: nuevoUsuario.rol
      },
      token
    });

  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ 
      error: 'Error al registrar usuario',
      mensaje: error.message 
    });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Datos incompletos',
        mensaje: 'Email y contraseña son requeridos' 
      });
    }

    // Buscar usuario
    const usuario = await Usuario.obtenerPorEmail(email);
    if (!usuario) {
      return res.status(401).json({ 
        error: 'Credenciales inválidas',
        mensaje: 'Email o contraseña incorrectos' 
      });
    }

    // Verificar contraseña
    const passwordValido = await Usuario.verificarPassword(password, usuario.password);
    if (!passwordValido) {
      return res.status(401).json({ 
        error: 'Credenciales inválidas',
        mensaje: 'Email o contraseña incorrectos' 
      });
    }

    // Generar token
    const token = generarToken(usuario);

    res.json({
      mensaje: 'Login exitoso',
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        telefono: usuario.telefono,
        empresa: usuario.empresa
      },
      token
    });

  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ 
      error: 'Error al iniciar sesión',
      mensaje: error.message 
    });
  }
};

// Obtener perfil del usuario autenticado
const obtenerPerfil = async (req, res) => {
  try {
    res.json({
      usuario: {
        id: req.usuario.id,
        nombre: req.usuario.nombre,
        email: req.usuario.email,
        rol: req.usuario.rol,
        telefono: req.usuario.telefono,
        empresa: req.usuario.empresa
      }
    });
  } catch (error) {
    console.error('Error al obtener perfil:', error);
    res.status(500).json({ 
      error: 'Error al obtener perfil',
      mensaje: error.message 
    });
  }
};

// Actualizar perfil
const actualizarPerfil = async (req, res) => {
  if (req.usuario.rol === 'admin_demo') {
    return res.status(403).json({
      mensaje: 'El perfil demostrativo es de solo lectura'
    });
  }
  try {
    const { nombre, telefono, empresa, password } = req.body;
    const datosActualizar = {};

    if (nombre) datosActualizar.nombre = nombre;
    if (telefono) datosActualizar.telefono = telefono;
    if (empresa) datosActualizar.empresa = empresa;
    if (password) datosActualizar.password = password;

    const usuarioActualizado = await Usuario.actualizar(req.usuario.id, datosActualizar);

    res.json({
      mensaje: 'Perfil actualizado exitosamente',
      usuario: usuarioActualizado
    });

  } catch (error) {
    console.error('Error al actualizar perfil:', error);
    res.status(500).json({ 
      error: 'Error al actualizar perfil',
      mensaje: error.message 
    });
  }
};

module.exports = {
  registrar,
  login,
  obtenerPerfil,
  actualizarPerfil
};