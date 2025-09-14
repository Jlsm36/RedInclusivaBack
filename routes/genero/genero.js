const express = require('express');

const app = express();
const { verificaToken } = require('../../middlewares/autenticacion')
let Genero = require('../../models/genero/genero');

//======================================================
//                  LISTADO DE GENEROS
//======================================================

app.get('/', verificaToken, (req, res) => {
    Genero.find({})
        .populate('usuario', 'nick email')
        .exec((err, generos) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar los generos',
                    err
                });
            };

            res.json({
                ok: true,
                generos
            });
        })
});


//======================================================
//                  REGISTRO NUEVOS GENEROS
//======================================================

app.post('/', verificaToken, (req, res) => {
    let body = req.body;

    let genero = new Genero({
        nombre: body.nombre,
        fechaRegistro: body.fechaRegistro,
        usuario: req.usuario._id
    });

    genero.save((err, generoDB) => {
        if (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Ha surgido un error al tratar de crear un nuevo genero',
                err
            });
        };

        res.status(201).json({
            ok: true,
            genero: generoDB,
            mensaje: `El Genero ${genero.nombre}, se registro exitosamente`
        });
    });
});

module.exports = app;