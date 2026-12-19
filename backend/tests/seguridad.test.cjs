// Pruebas aisladas: no cargan dotenv, PostgreSQL, correo ni servicios externos.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const seguridad = require('../config/seguridad');
const validacion = require('../utils/validacion');
const errores = require('../utils/errores');
const { ErrorSolicitud } = errores;

function cargar(archivo, dependencias = {}, env = {}) {
  const module = { exports: {} };
  const filename = path.join(__dirname, '..', archivo);
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    module, exports: module.exports, process: { env },
    require(nombre) {
      if (Object.hasOwn(dependencias, nombre)) return dependencias[nombre];
      if (nombre.endsWith('/validacion')) return validacion;
      if (nombre.endsWith('/errores')) return errores;
      throw new Error('Dependencia no simulada: ' + nombre);
    },
    URLSearchParams, console: { log() {}, error() {}, warn() {} }
  }, { filename });
  return module.exports;
}
function respuesta() {
  return { statusCode: 200, body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}
const error400 = err => err instanceof ErrorSolicitud && err.statusCode === 400;

test('el modo demo falla en cerrado ante variable ausente o mal escrita', () => {
  for (const env of [{}, { DEMO_MODE: 'TRUE' }, { DEMO_MODE: '0' }, { DEMO_MODE: 'true' }]) {
    assert.equal(seguridad.modoDemo(env), true);
  }
  assert.equal(seguridad.modoDemo({ DEMO_MODE: 'false' }), false);
});
test('correo desactivado en demo incluso si EMAIL_ENABLED=true', () => {
  assert.equal(seguridad.correoHabilitado({ DEMO_MODE: 'true', EMAIL_ENABLED: 'true' }), false);
  assert.equal(seguridad.correoHabilitado({ DEMO_MODE: 'false', EMAIL_ENABLED: 'true' }), true);
});
test('roles permitidos dependen del modo y no confunden admin con admin_demo', () => {
  assert.equal(seguridad.rolPermitido('admin', {}), false);
  assert.equal(seguridad.rolPermitido('admin_demo', {}), true);
  assert.equal(seguridad.rolPermitido('admin_demo', { DEMO_MODE: 'false' }), false);
  assert.equal(seguridad.rolPermitido('admin', { DEMO_MODE: 'false' }), true);
  assert.equal(seguridad.rolPermitido('cliente', {}), true);
});
test('middleware bloquea toda escritura salvo el login exacto', () => {
  const config = cargar('config/seguridad.js', {}, {});
  for (const method of ['POST','PUT','PATCH','DELETE','TRACE']) {
    const res = respuesta();
    config.protegerDemo({ method, path: '/api/productos' }, res, () => assert.fail('Escritura autorizada'));
    assert.equal(res.statusCode, 403);
  }
  for (const [method, ruta] of [['GET','/api/productos'],['HEAD','/api/productos'],['OPTIONS','/api/auth/login'],['POST','/api/auth/login']]) {
    let next = false;
    config.protegerDemo({method,path:ruta}, respuesta(), () => {next=true;});
    assert.equal(next,true);
  }
  const res = respuesta();
  config.protegerDemo({method:'POST',path:'/api/auth/login/otra-ruta'},res,()=>assert.fail());
  assert.equal(res.statusCode,403);
});
test('trust proxy requiere configuración válida explícita', () => {
  assert.equal(seguridad.saltosProxy({}), 0);
  assert.equal(seguridad.saltosProxy({ TRUST_PROXY_HOPS: '1' }), 1);
  assert.throws(() => seguridad.saltosProxy({ TRUST_PROXY_HOPS: 'true' }));
});
test('producto rechaza nombres de columnas arbitrarios y cambios de activo', () => {
  assert.throws(() => validacion.validarProducto({'nombre = NULL, stock': 9}, true), error400);
  assert.throws(() => validacion.validarProducto({activo:true},true), error400);
  assert.throws(() => validacion.validarProducto(JSON.parse('{"__proto__":{"activo":true}}'),true),error400);
});
test('producto valida tipo, importes, stock, longitud y ruta de imagen', () => {
  for (const payload of [{precio:-1},{precio:'1.234'},{stock:'1.5'},{tipo:'otro'},{nombre:' '},{imagen_url:'javascript:alert(1)'},{imagen_url:'//example.com/x'},{nombre:'a'.repeat(201)}]) {
    assert.throws(() => validacion.validarProducto(payload,true),error400);
  }
  assert.deepEqual(validacion.validarProducto({nombre:'Aceite',tipo:'aceite',precio:'45.99',stock:'0',imagen_url:'/images/productos/aceite.webp'}),
    {nombre:'Aceite',tipo:'aceite',precio:45.99,stock:0,imagen_url:'/images/productos/aceite.webp'});
});
test('perfil rechaza rol, email y campos arbitrarios', () => {
  assert.throws(()=>validacion.validarPerfil({rol:'admin'}),error400);
  assert.throws(()=>validacion.validarPerfil({email:'otro@example.com'}),error400);
  assert.deepEqual(validacion.validarPerfil({nombre:' Cliente ',empresa:''}),{nombre:'Cliente',empresa:null});
});
test('paginación, filtros y fechas se limitan en servidor', () => {
  assert.deepEqual(validacion.filtrosProductos({}),{limite:500,offset:0});
  assert.equal(validacion.filtrosProductos({precio_max:'0'}).precio_max,0);
  for (const q of [{limite:501},{limite:'0'},{offset:'-1'},{offset:'1e3'},{precio_min:'10',precio_max:'1'},{tipo:['aceite']}]) {
    assert.throws(()=>validacion.filtrosProductos(q),error400);
  }
  for (const q of [{fecha_desde:'2026-02-30'},{fecha_desde:'2026-12-19',fecha_hasta:'2026-12-18'},{estado:['pagado']}]) {
    assert.throws(()=>validacion.filtrosCotizaciones(q),error400);
  }
  assert.equal(validacion.filtrosCotizaciones({fecha_hasta:'2026-12-19'}).fecha_hasta,'2026-12-19');
});
test('identificadores, email y contraseñas inválidos se rechazan', () => {
  for(const value of ['1.2','1e2','-1',0,2147483648]) assert.throws(()=>validacion.id(value),error400);
  assert.throws(()=>validacion.email('uno@example.com,dos@example.com'),error400);
  assert.throws(()=>validacion.clave('a'.repeat(73)),error400);
});
test('modelo Producto bloquea UPDATE arbitrario antes de consultar SQL', async () => {
  let llamadas=0;
  const Producto=cargar('models/Producto.js',{'../config/database':{query:async()=>{llamadas++;return {rows:[]};}}});
  await assert.rejects(()=>Producto.actualizar(1,{'columna no permitida':7}),error400);
  assert.equal(llamadas,0);
});
test('modelo Producto parametriza valores válidos y respeta precio máximo cero', async () => {
  let sql, valores;
  const Producto=cargar('models/Producto.js',{'../config/database':{query:async(q,v)=>{sql=q;valores=v;return {rows:[{id:1}]};}}});
  await Producto.actualizar(1,{nombre:"Aceite 'especial'",precio:'10.50'});
  assert.match(sql,/nombre = \$1, precio = \$2/);
  assert.equal(valores[0],"Aceite 'especial'");
  assert.equal(valores[1],10.5);
  assert.equal(valores[2],1);
  await Producto.listar({precio_max:0,limite:10});
  assert.match(sql,/precio <= \$1/);
  assert.equal(valores[0],0);
});
test('modelo Usuario protege rol y cifra nueva contraseña', async () => {
  let sql, valores, llamadas=0;
  const Usuario=cargar('models/Usuario.js',{'../config/database':{query:async(q,v)=>{llamadas++;sql=q;valores=v;return {rows:[{id:1}]};}},bcryptjs:{hash:async()=> 'HASH_SIMULADO'}});
  await assert.rejects(()=>Usuario.actualizar(1,{rol:'admin'}),error400);
  assert.equal(llamadas,0);
  await Usuario.actualizar(1,{password:'clave-segura'});
  assert.equal(valores[0],'HASH_SIMULADO');
  assert.doesNotMatch(sql,/RETURNING[^]*password/);
});
test('detalle público oculta productos inactivos', async () => {
  const controller=cargar('controllers/productosController.js',{'../models/Producto':{obtenerPorId:async()=>({id:1,activo:false})}});
  const res=respuesta();
  await controller.obtenerProductoPorId({params:{id:'1'}},res);
  assert.equal(res.statusCode,404);
});
test('error interno inesperado no filtra su mensaje ni detalles', async () => {
  const controller=cargar('controllers/productosController.js',{'../models/Producto':{listar:async()=>{throw new Error('DETALLE_INTERNO_SIMULADO');}}});
  const res=respuesta();
  await controller.obtenerProductos({query:{}},res);
  assert.equal(res.statusCode,500);
  assert.doesNotMatch(JSON.stringify(res.body),/DETALLE_INTERNO_SIMULADO/);
});
test('JWT limita algoritmo y duración; el rol proviene de la BD', async () => {
  let opciones, claims, usuario={id:1,rol:'cliente'};
  const auth=cargar('middleware/auth.js',{
    jsonwebtoken:{verify:(token,secret,opts)=>{opciones=opts;return{id:1,rol:'admin'};},
      sign:(payload,secret,opts)=>{claims=payload;opciones=opts;return 'token-ficticio';}},
    '../models/Usuario':{obtenerPorId:async()=>usuario},
    '../config/seguridad':{rolPermitido:rol=>seguridad.rolPermitido(rol,{})}
  },{JWT_SECRET:'SOLO_PRUEBAS_SIN_VALOR_REAL'});
  auth.generarToken({id:1,rol:'admin_demo',email:'fake@example.com'});
  assert.equal(opciones.expiresIn,'2h');
  assert.equal(opciones.algorithm,'HS256');
  assert.equal(claims.rol,undefined);
  const req={headers:{authorization:'Bearer token-ficticio'}};
  let next=false;
  await auth.verificarToken(req,respuesta(),()=>{next=true;});
  assert.equal(next,true);
  assert.equal(req.usuario.rol,'cliente');
  assert.equal(opciones.algorithms[0],'HS256');
  assert.equal(opciones.maxAge,'2h');
  usuario={id:1,rol:'admin'};
  const res=respuesta();
  await auth.verificarToken(req,res,()=>assert.fail());
  assert.equal(res.statusCode,401);
});
test('login no expone hash ni autoriza el administrador real en demo', async () => {
  let rol='admin';
  const auth=cargar('controllers/authController.js', {
    '../models/Usuario': {obtenerPorEmail:async()=>({id:1,nombre:'Demo',rol,email:'demo@example.com',password:'HASH_SIMULADO'}),verificarPassword:async()=>true},
    '../middleware/auth':{generarToken:()=> 'token-ficticio'},
    '../config/seguridad':{modoDemo:()=>true,rolPermitido:r=>seguridad.rolPermitido(r,{})}
  });
  const req={body:{email:'demo@example.com',password:'clave-ficticia'}};
  let res=respuesta();
  await auth.login(req,res);
  assert.equal(res.statusCode,401);
  rol='admin_demo';res=respuesta();
  await auth.login(req,res);
  assert.equal(res.statusCode,200);
  assert.equal(res.body.usuario.rol,'admin_demo');
  assert.equal(res.body.usuario.password,undefined);
});
test('cotización usa identidad autenticada y no toma precio enviado', async () => {
  let recibidos;
  const controlador=cargar('controllers/cotizacionesController.js',{
    '../models/Cotizacion':{crear:async(datos,items)=>{recibidos={datos,items};return {id:7};}},
    '../utils/email':{},'../config/seguridad':{correoHabilitado:()=>false}
  });
  const res=respuesta();
  await controlador.crearCotizacion({usuario:{id:9},body:{nombre_cliente:'Cliente',email_cliente:'demo@example.com',items:[{producto_id:2,cantidad:3,precio_unitario:0.01}]}},res);
  assert.equal(res.statusCode,201);
  assert.equal(recibidos.datos.usuario_id,9);
  assert.equal(recibidos.items[0].precio_unitario,undefined);
  await controlador.crearCotizacion({body:{nombre_cliente:'Cliente',email_cliente:'demo@example.com',items:Array(101).fill({producto_id:2,cantidad:3})}},res);
  assert.equal(res.statusCode,400);
});
test('cotización de otro cliente devuelve 403 y lista filtra por usuario', async () => {
  let filtros;
  const controlador=cargar('controllers/cotizacionesController.js',{
    '../models/Cotizacion':{obtenerPorId:async()=>({id:2,usuario_id:10}),listar:async(f)=>{filtros=f;return[];}},
    '../utils/email':{},'../config/seguridad':{correoHabilitado:()=>false}
  });
  let res=respuesta();
  await controlador.obtenerCotizacionPorId({usuario:{id:9,rol:'cliente'},params:{id:'2'}},res);
  assert.equal(res.statusCode,403);
  res=respuesta();
  await controlador.listarCotizaciones({usuario:{id:9,rol:'cliente'},query:{usuario_id:'10'}},res);
  assert.equal(res.statusCode,200);
  assert.equal(filtros.usuario_id,9);
});
test('correo demo no carga Nodemailer y correo real escapa HTML', async () => {
  const demo=cargar('utils/email.js',{'../config/seguridad':{correoHabilitado:()=>false}});
  await demo.enviarEmailCotizacion('demo@example.com','Demo',{id:1});
  let mail;
  const real=cargar('utils/email.js',{'../config/seguridad':{correoHabilitado:()=>true},nodemailer:{createTransport:()=>({sendMail:async m=>{mail=m;}})}});
  await real.enviarEmailCotizacion('demo@example.com','<b>Demo</b>',{id:1});
  assert.match(mail.html,/&lt;b&gt;Demo&lt;\/b&gt;/);
  assert.doesNotMatch(mail.html,/<b>Demo/);
});
test('captcha utiliza POST de formulario con timeout y no consulta con secreto en URL', async () => {
  let captura;
  const captcha=cargar('utils/captcha.js',{axios:{post:async(...args)=>{captura=args;return {data:{success:true}};}}},{RECAPTCHA_V2_SECRET_KEY:'VALOR_SIMULADO'});
  assert.equal((await captcha.verificarCaptcha('token-ficticio')).success,true);
  assert.equal(captura[0],'https://www.google.com/recaptcha/api/siteverify');
  assert.match(captura[1],/secret=VALOR_SIMULADO/);
  assert.equal(captura[2].timeout,8000);
  assert.equal(captura[2].maxRedirects,0);
});
test('modelo de cotizaciones filtra fecha final inclusiva y parametriza el intervalo', async () => {
  let sql, valores;
  const Cotizacion=cargar('models/Cotizacion.js', {
    '../config/database':{query:async(q,v)=>{sql=q;valores=v;return {rows:[]};}},
    './Producto':{}
  });
  await Cotizacion.listar({usuario_id:9,fecha_desde:'2026-12-01',fecha_hasta:'2026-12-19',limite:50});
  assert.match(sql,/c\.creado_en >=/);
  assert.match(sql,/c\.creado_en < /);
  assert.match(sql,/America\/Guayaquil/);
  assert.equal(valores[0],9);
  assert.equal(valores[1],'2026-12-01');
  assert.equal(valores[2],'2026-12-19');
  assert.equal(valores[3],50);
});
test('creación de cotización revierte y libera conexión si un producto no está disponible', async () => {
  const llamadas=[];
  let liberada=false;
  const client={
    query:async(q,v)=>{
      llamadas.push(q.trim());
      if (q.includes('INSERT INTO cotizaciones')) return {rows:[{id:1}]};
      if (q.includes('INSERT INTO cotizacion_items')) return {rowCount:0,rows:[]};
      return {rows:[]};
    },
    release:()=>{liberada=true;}
  };
  const Cotizacion=cargar('models/Cotizacion.js', {'../config/database':{connect:async()=>client},'./Producto':{}});
  await assert.rejects(()=>Cotizacion.crear({nombre_cliente:'Demo',email_cliente:'demo@example.com'},[{producto_id:1,cantidad:1}]),err=>err instanceof ErrorSolicitud&&err.statusCode===409);
  assert.equal(llamadas[0],'BEGIN');
  assert.equal(llamadas.at(-1),'ROLLBACK');
  assert.equal(liberada,true);
  assert.equal(llamadas.includes('COMMIT'),false);
});
