const express = require('express');

const app = express();
// const { verificaToken } = require('../../../middlewares/autenticacion')
let Usuario = require('../../models/usuario/usuarios');


//======================================================
//  ** PARA MODIFICAR LAS FECHAS DE FIRMA DE PROYECTOS
//======================================================

app.put('/', (req, res) => {
    let body = req.body;
    (async () => {
        try {
            let usuario = await Usuario.findById(body.id_usuario);
            let encontrado = usuario.proyectosFirmados.findIndex(f=>f.proyecto_id===body.proyectoFirmado);

            if(encontrado<0){
                let actualizar = usuario.proyectosFirmados;
                actualizar.push({proyecto_id: body.proyectoFirmado, firmaFicha: body.firmaFicha, firmaDeclaracion: body.firmaDeclaracion }); 
                let options = {new: true, upsert: true, useFindAndModify: true};
                usuario = await Usuario.findOneAndUpdate({_id:body.id_usuario},{proyectosFirmados: actualizar},options);
                res.status(200).json({
                    ok: true,
                    usuario
                });
            }else{
                let actualizado = usuario.proyectosFirmados;
                actualizado[encontrado]= {proyecto_id: body.proyectoFirmado, firmaFicha: body.firmaFicha, firmaDeclaracion: body.firmaDeclaracion};
                let options = {new: true, upsert: true, useFindAndModify: true};
                usuario = await Usuario.findOneAndUpdate({_id:body.id_usuario},{proyectosFirmados: actualizado},options);
                res.status(200).json({
                    ok: true,
                    usuario
                });
            }
        } catch (err) {
            res.status(500).json({
                ok: false,
                mensaje: 'Error al modificar la fecha de firma de proyecto',
                err: err
            });
        }
    })();


    })


module.exports = app;