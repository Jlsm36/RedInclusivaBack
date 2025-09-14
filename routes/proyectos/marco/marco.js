const express = require('express');

const app = express();
// const { verificaToken } = require('../../../middlewares/autenticacion')
let Marco = require('../../../models/Proyectos/importaciones/marco/importMarco');

//======================================================
//                  LISTADO DE ACTUACIONES MARCO
//======================================================

app.get('/', (req, res) => {
    Propuesta.find({})
        .exec((err, marco) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar los marcos',
                    err
                });
            };

            res.json({
                ok: true,
                marco
            });
        })
});


//======================================================
//           REGISTRO NUEVA ACTUACION MARCO
//======================================================

app.post('/', (req, res) => {
    let body = req.body;

    let propuesta = new Propuesta({
        contacto: body.contacto,
        telefono: body.telefono,
        email: body.email,
        comunidad: body.comunidad,
        inmueble: body.inmueble,
        superficie: body.superficie,
        localidad: body.localidad,
        direccion: body.direccion,
        numero: body.numero,
        pisoyletra: body.pisoyletra,
        fechaEntrada: body.fechaEntrada,
    });

    propuesta.save((err, marcoDB) => {
        if (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Ha surgido un error al tratar de crear una nueva actuacion Marco',
                err
            });
        };

        res.status(201).json({
            ok: true,
            propuesta: marcoDB,
            mensaje: `La propuesta: ${propuesta.contacto}, se registro exitosamente`
        });
    });
});

module.exports = app;