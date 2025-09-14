// Requires, son librerias pesonalizadas o de terceros

var express = require('express');
var mongoose = require('mongoose');
var bodyParser = require('body-parser');
var cors = require('cors');
const nodemailer = require("nodemailer");
var path = require('path');

var app = express();

// ===============  CORS ======================
app.use(cors({
    origin: '*',
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
}));
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Authorization, X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Allow-Request-Method');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
    res.header('Allow', 'GET, POST, OPTIONS, PUT, DELETE');
    next();
});

// ========== Conexión a la base de datos ==========
mongoose.connect('mongodb://localhost:27017/AndaluciaInclusiva', { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log('Base de datos: \x1b[32m%s\x1b[0m', 'online'))
    .catch(err => { throw err; });

// ========== IMPORTAR RUTAS ==========
const usuarioFormDataRoutes = require('./routes/usuario/usuario_formdata');
const usuarioRoutes = require('./routes/usuario/usuario');
let usuarioModifyDateRoutes = require('./routes/usuario/usuario_modify_date');
let proyectoRoutes = require('./routes/proyecto/proyecto');
let filtroRoutes = require('./routes/usuario/usuario_filter');
let provinciaRoutes = require('./routes/Paises/provincia');
let municipioRoutes = require('./routes/Paises/municipio');
let cuestionarioRoutes = require('./routes/cuestionario/cuestionario');
let asistenciaRoutes = require('./routes/asistencia/asistencia');
let assistanceEventRoutes = require('./routes/assistance/assistanceEvent');
let filtroAsistenciasRoutes = require('./routes/asistencia/asistenciaFilter');
let filtroTablaUsuarioProyectoRoutes = require('./routes/Tablas/filtroTablaUsuarioProyecto');
let loginRoutes = require('./routes/user/login/login');
let registerRoutes = require('./routes/user/register/register');
let userRoutes = require('./routes/user/users');
const dashboardHomeRoutes = require('./routes/dashboard/home/index');
const proyectoAddProjectRoutes  = require('./routes/usuario/usuario-add-project')
const assignWithAuthorizationRoutes = require('./routes/usuario/proyecto-formdata');

// ========== RUTAS QUE USAN FORM-DATA/MULTER (antes de los body-parsers) ==========

app.use('/usuario-formdata', usuarioFormDataRoutes);
// ========== BODY-PARSERS PARA EL RESTO ==========
app.use(express.json({limit: '100mb'}));
app.use(express.urlencoded({ limit: '100mb', extended: true, parameterLimit: 50000 }));

// ========== RUTAS NORMALES ==========
app.use('/usuario', usuarioRoutes); 
app.use('/proyecto', proyectoRoutes);
app.use('/proyecto/add-project', proyectoAddProjectRoutes);
app.use('/usuarioModifyDate', usuarioModifyDateRoutes);
app.use('/provincia', provinciaRoutes);
app.use('/filtro', filtroRoutes);
app.use('/municipio', municipioRoutes);
app.use('/asistencia', asistenciaRoutes);
app.use('/assistancehistory', assistanceEventRoutes);
app.use('/cuestionario', cuestionarioRoutes);
app.use('/filtroAsistencias', filtroAsistenciasRoutes);
app.use('/filtroTablaUsuarioProyecto', filtroTablaUsuarioProyectoRoutes);
app.use('/register', registerRoutes);
app.use('/login', loginRoutes);
app.use('/users', userRoutes);
app.use('/dashboard-home/', dashboardHomeRoutes);
app.use('/usuario/proyecto-formdata', assignWithAuthorizationRoutes);

// ========== ESTÁTICOS Y SPA ==========
app.use('/', express.static('client', { redirect: false }));
app.get('*', function (req, res, next) {
    res.sendFile(path.resolve('client/index.html'));
});

// ========== INICIAR SERVIDOR ==========
const PORT = process.env.PORT || 3006;
app.listen(PORT, () => {
    console.log('Express server puerto %s: \x1b[32m%s\x1b[0m', PORT, 'online');
});



