

const express = require('express');
const bcrypt = require('bcryptjs');
// Para crear los tokens
// npm install jsonwebtoken --save
const jwt = require('jsonwebtoken');

// Vamos a recuperar la variable SEED que ocupa en config
var SEED = require('../../../config/config').SEED;


// Levantar las variables.
const app = express();


// Ocupar el modelo del usuario
let Usuario = require('../../../models/user/user');


//======================================================
//                LOGIN
//======================================================


app.post('/', (req, res) => {
    let body = req.body;
    // console.log('Login attempt:', body);

    (async () => {
        try {
            let usuarioDB = await Usuario.findOne({
                $or: [
                    { email: body.usuario },
                    { nick: body.usuario }
                ]
            })
            .populate('provinciasAutorizadas')
            .populate('proyectosAutorizados');

            if (!usuarioDB) {
                return res.status(400).json({
                    ok: false,
                    mensaje: 'Email incorrectas',
                    errors: { message: 'Usuario no encontrado' }
                });
            }

            //Ver si coincide la contraseña
            if (!bcrypt.compareSync(body.password, usuarioDB.password)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: 'Pasword incorrecto',
                    errors: { message: 'Contraseña incorrecta' }
                });
            }
            // Entramos a la condicion de tod correcto
            usuarioDB.password = 'a$kji8jjdnns90'; // Es unfake, paa que se rompan la cabeza

            // CREAMOS UN TOKEN !!!!!
            // la variable SEED proviene de config
            let token = jwt.sign({ usuario: usuarioDB }, SEED, { expiresIn: 43200000 }); // 12h

            res.status(200).json({
                ok: true,
                mensaje: 'Login correcto',
                usuario: usuarioDB,
                token: token,
                id: usuarioDB._id
            });
        } catch (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Error en base de Datos',
                errors: err
            });
        }
    })();
});

module.exports = app;
