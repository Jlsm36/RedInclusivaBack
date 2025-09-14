const express = require('express');

const app = express();
const { verificaToken } = require('../../middlewares/autenticacion')
let Cuestionario = require('../../models/cuestionario/cuestionario');
// let ComentariosPb = require('../../../models/Proyectos/pb/comentario');
let Usuario = require('../../models/usuario/usuarios');
var mongoose = require('mongoose')

//======================================================
//         LISTADO DE TODAS LOS CUESTIONARIOS
//======================================================

app.get('/', (req, res) => {
    Cuestionario.find({})
        .exec((err, asistencia) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar los cuestionarios',
                    err
                });
            };

            res.json({
                ok: true,
                asistencia
            });
        });
});





//======================================================
//     CREAR UN NUEVO CUESTIONARIO
//======================================================

app.post('/', (req, res, next) => {

    var body = req.body;


    var cuestionario = new Cuestionario({
        asistencia:     body.asistencia,
        fRegistro:      body.fRegistro,
        uno:            body.uno,
        dos:            body.dos,
        tres:           body.tres,
        cuatro:         body.cuatro,
        cinco:          body.cinco,
        observaciones:  body.observaciones,
        firmado:        body.firmado, 
        user:           body.user 
    });
    
    cuestionario.save((err, cuestioanrio) => {
        if (err) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Error al crear elcuestionario',
                err: err
            });
        }
        // Si todo es correcto tenemos que actualizar el dato de aistencia en usuario grabando el id del cuestionario.
        
        res.status(200).json({
            ok: true,
            cuestionario
        });
    });
});
 

//======================================================
//     ACTUALIZAR UN CUESTIOANRIO
//======================================================

app.put('/', (req, res) => {
    let body = req.body;
    let options = {upsert: false, useFindAndModify: false};
    Cuestionario.findOneAndUpdate({_id:body.id},body,options).exec((err, cuestionario) => {
        if (err) {
            console.log('error',err)
            return res.status(400).json({
                ok: false,
                mensaje: 'Error al crear elcuestionario',
                err: err
            });
        };
        res.status(200).json({
            ok: true,
            cuestionario
        });
    });
});


//======================================================
//      BUSCAR  UNA CUESTIONARIO  POR UN ID
//======================================================
// app.post('/:id',(req, res, next)=>{
//     var id =req.params.id;
//     var body = req.body;
//     Cuestionario.find({usuario: body.usuario, id_proyecto: body.proyecto})
//         .populate('id_proyecto')
//         .exec((err, asistencia) => {
//             if (err) {
//                 return res.status(500).json({
//                     ok: false,
//                     mensaje: 'Error al cargar las asistencias',
//                     err: err
//                 });
//             };

//             res.json({
//                 ok: true,
//                 asistencia
//             });
//         })
// });

module.exports = app;