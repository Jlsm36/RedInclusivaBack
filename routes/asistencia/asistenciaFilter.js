const express = require('express');

const app = express();
const { verificaToken } = require('../../middlewares/autenticacion')
let Asistencia = require('../../models/aisitencia/aistencia');
// let ComentariosPb = require('../../../models/Proyectos/pb/comentario');
let Usuario = require('../../models/usuario/usuarios');
var mongoose = require('mongoose')

//========================================================================================================
//      Realmente es un get camuflado. 
//      ESTO LO UTILIZAREMOS PARA HACER LAS BUSQUEDAS POR FILTROS QUE NOS LLEGA DESDE EL FRONT
//========================================================================================================



app.put('/', (req, res) => {
    
    var body = req.body;
    // console.log('hemos entrado en put usuario_filtrar y la data es: ',body)
    // .populate({ path: 'usuario', select: 'municipio' })
    
    Asistencia.find(body).populate({
        path: 'usuario',
        select: 'municipio',
        populate: { path: 'municipio' }
     })
        .exec((err, asistencia) => {
            if (err) {
                
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar los Usuarios',
                    err
                });
            };

            res.json({
                ok: true,
                asistencia
            });
        });

});

app.get('/filtro', async (req, res) => {
    try {
        // Ejemplo de filtro, ajusta según tu lógica
        const filtro = {}; // Construye el filtro según req.query o req.body
        const asistencias = await Asistencia.find(filtro)
            .populate('usuario')
            .populate('proyecto');
        res.status(200).json({
            success: true,
            message: "Asistencias filtradas correctamente",
            data: { asistencias, total: asistencias.length }
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Error al filtrar asistencias",
            errors: err
        });
    }
});


module.exports = app;