const express = require('express');

const app = express();
const { verificaToken } = require('../../middlewares/verificaToken')
let Proyecto = require('../../models/proyecto/proyecto');
let Usuario = require('../../models/usuario/usuarios');

//======================================================
//                  LISTADO DE PROYECTOS
//======================================================

app.get('/', verificaToken, async (req, res) => {
    try {
        const proyectos = await Proyecto.find({});
        res.json({
            success: true,
            message: "Usuario creado correctamente",
            data: { proyectos }
        });
    } catch (err) {
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al cargar los Proyectos',
            err
        });
    }
});

//======================================================
//                  BORRAR USUARIOS
//======================================================

// app.delete('/', (req, res) => {
//     console.log('HA ENTRADO BORRAR');
//     Usuario.deleteMany({},(err, pbDb) => {
//         if (err) {
//             return res.status(500).json({
//                 ok: false,
//                 mensaje: 'Ha surgido un error al tratar de crear una nueva actuacion Marco',
//                 err
//             });
//         };
//     });
// });


//======================================================
//       ** ESTO HAY QUE HACERLO BIEN    REGISTRO NUEVO PROYECTO
//======================================================

// app.post('/', (req, res) => {
//     let body = req.body;
//     var i = 0;
//     var v = 0;
//     for (let item of req.body) {
//         let options = {new: true, upsert: true, useFindAndModify: false};
//         Proyecto.findOneAndUpdate({Actuacion:item.Actuacion},item,options).exec((err, audiences) => {
//                     if (err) {console.log('error'),err}
//                 });
//         i = i + 1
//         // if (i >=body.length){
//         //     console.log('SE TERMINO')
//         // }
//     } 
// });

app.post('/', verificaToken, async (req, res, next) => {
    console.log('HA ENTRADO CREAR PROYECTO');
    try {
        var body = req.body;
        console.log('Cuerpo de la solicitud:', body);

        var proyecto = new Proyecto({
            nombre: body.nombre,
            abreviatura: body.abreviatura,
            observaciones: body.observaciones,
            expediente: body.expediente,
            user: body.user,
            fRegistro: body.fRegistro,
            activo: body.activo,
        });

        const proyectoGuardado = await proyecto.save();
        console.log('Proyecto guardado:', proyectoGuardado);

        res.status(200).json({
            success: true,
            message: 'Proyecto creado correctamente',
            data:  proyectoGuardado ,
        });
    } catch (err) {
        return res.status(400).json({
            success: false,
            message: 'Error al crear proyecto',
            data: [],
            errors: err,
        });
    }
});

app.put('/', verificaToken,(req, res) => {
    let body = req.body;
    let options = {new: true, upsert: true, useFindAndModify: false};
    Proyecto.findOneAndUpdate({_id:body._id},body,options).exec((err, proyectoActualizado) => {
        if (err) {console.log('error'),err};
        res.status(200).json({
            ok: true,
            proyecto: proyectoActualizado
        });
    });
})

module.exports = app;