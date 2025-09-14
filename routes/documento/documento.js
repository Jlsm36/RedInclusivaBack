const express = require('express');
const app = express();

const { verificaToken } = require('../../middlewares/autenticacion')

let Documento = require('../../models/documento/documento');

//======================================================
//                  LISTADO DE DOCUMENTOS
//======================================================

app.get('/', verificaToken, (req, res) => {
    Documento.find({})
        .populate('usuario', 'nick email')
        .exec((err, documentos) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar documentos',
                    err
                });
            };

            res.json({
                ok: true,
                documentos
            });
        })
});

//======================================================
//                  REGISTRO NUEVOS DOCUMENTOS
//======================================================

app.post('/', verificaToken, (req, res) => {
    let body = req.body;

    let documento = new Documento({
        nombre: body.nombre,
        fechaRegistro: body.fechaRegistro,
        usuario: req.usuario._id,
    });


    documento.save((err, documentoDB) => {
        if (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Ha surgido un error al tratar de crear un nuevo documento',
                err
            });
        };

        res.status(201).json({
            ok: true,
            documento: documentoDB,
            mensaje: `El Documento ${documento.nombre}, se registro exitosamente`
        })
    });
});

module.exports = app;