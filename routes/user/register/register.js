var express = require('express');

// para encriptar y comparar contraseñas encriptadas
// var bcrypt = require('bcrypt'); // No me creo que este sea el error.
var bcrypt = require('bcryptjs');

// Para comparar los tokens
// npm i jsonwebtoken --save
const { verificaToken } = require('../../../middlewares/verificaToken')


var app = express();

// IMPORTAMOS LOS MODELOS
var User = require('../../../models/user/user');




//======================================================
//                OBTENER TODOS LOS USUARIOS
//======================================================
// app.get('/', verificaToken, (req, res, next) => {
app.get('/',verificaToken, (req, res, next) => {
    User.find({})
    .populate('provinciasAutorizadas').populate('proyectosAutorizados')
        .exec(
            (err, users) => {
                if (err) {
                    return res.status(500).json({
                        ok: false,
                        mensaje: 'Error cargando usuarios',
                        errors: err
                    });
                }

                User.count({}, (err, conteo) => {
                    res.status(200).json({
                        ok: true,
                        users,
                        total: conteo
                    });
                });
            })
});


//======================================================
//                CREAR UN NUEVO USUARIO
//======================================================

//register
//app.post('/', verificaToken, (req, res, next) => {
app.post('/',verificaToken, (req, res, next) => {
    var body = req.body; // Extraemos el body

    var user = new User({
        nombre: body.nombre,
        nick: body.nick,
        email: body.email,
        apellidos: body.apellidos,
        puesto: body.puesto,
        provinciasAutorizadas: body.provinciasAutorizadas,
        proyectosAutorizados: body.proyectosAutorizados,
        password: bcrypt.hashSync(body.password, 10), // Encriptamos la contraseña
        role: body.role,
        fechaAlta: body.fechaAlta,
        fechaUltimoAcceso: body.fechaUltimoAcceso,
        activo: body.activo,
        // user: body.user
    });

    // Guardamos el usuario recogiendo si ha sido con éxito o con error
    user.save((err, userGuardado) => {

        if (err) {
            return res.status(400).json({
                ok: false,
                mensaje: ' Error al crear usuario',
                errors: err
            });
        }

        // Recogemos el exito
        res.status(200).json({
            ok: true,
            usuario: userGuardado
        });

    });
});



//======================================================
//                ACTUALIZAR UN  USUARIO
//======================================================
// app.put('/:id', verificaToken, (req, res, next) => {
app.put('/',verificaToken, async (req, res, next) => {
    try {
        const body = req.body;
        const id = body._id;
        let user = await User.findById(id);
        if (!user) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El usuario con el id ' + id + ' no existe',
                errors: { message: 'No existe un usuario con ese ID' }
            });
        }

        // Actualiza los campos
        if (body.nombre) user.nombre = body.nombre;
        if (body.apellidos) user.apellidos = body.apellidos;
        if (body.nick) user.nick = body.nick;
        if (body.email) user.email = body.email;
        if (body.puesto) user.puesto = body.puesto;
        if (body.role) user.role = body.role;
        if (body.provinciasAutorizadas) user.provinciasAutorizadas = body.provinciasAutorizadas;
        if (body.proyectosAutorizados) user.proyectosAutorizados = body.proyectosAutorizados;
        if (body.password) user.password = bcrypt.hashSync(body.password, 10);
        if (body.fechaAlta) user.fechaAlta = body.fechaAlta;
        if (body.fechaUltimoAcceso) user.fechaUltimoAcceso = body.fechaUltimoAcceso;
        user.activo = body.activo;

        const userGuardado = await user.save();
        userGuardado.password = 'Anrasia*'; // Fake password
        res.status(201).json({
            ok: true,
            user: userGuardado
        });
    } catch (err) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Error al actualizar usuario',
            errors: err
        });
    }
});


//======================================================
//                OBTENER  UN USUARIO POR ID
//======================================================

app.get('/:id',verificaToken,  (req, res, next) => {
    var id = req.params.id;
    User.findById(id)
        .exec((err, usuario) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al buscar usuario',
                    erros: err
                });
            }
            if (!usuario) {
                return res.status(400).json({
                    ok: false,
                    mensaje: 'El usuario con el id' + id + 'no Existe',
                    errors: { message: 'No existe un usuario' }
                })
            }

            res.status(200).json({
                ok: true,
                usuario: usuario
            })
        })
});

module.exports = app;