const express = require('express');

const app = express();
const { verificaToken } = require('../../middlewares/autenticacion')
let Asistencia = require('../../models/aisitencia/aistencia');
let AssistanceEvent = require('../../models/aisitencia/asistenciaEvent');
// let ComentariosPb = require('../../../models/Proyectos/pb/comentario');
let Usuario = require('../../models/usuario/usuarios');
var mongoose = require('mongoose')

//======================================================
//         LISTADO DE TODAS LAS ASISTENCIAS
//======================================================
// app.get('/', (req, res) => {
//     console.log('inicio de listado');
//     Asistencia.find({servicio: 'ASISTENTE PERSONAL'})
//         .exec((err, asistencia) => {
//             console.log('terminó la consulta');
//             if (err) {
//                 return res.status(500).json({
//                     ok: false,
//                     mensaje: 'Error al cargar las asistencias',
//                     err
//                 });
//             };
//     
//             res.json({
//                 ok: true,
//                 asistencia
//             });
//         })
// });



app.get('/', (req, res) => {
   
    Asistencia.find({})
        .populate('Id_Proyecto').populate('provincia').populate('cuestionario')
        .exec((err, asistencia) => {
            
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar las asistencias',
                    err
                });
            };
           
            res.json({
                ok: true,
                asistencia
            });
        })

    // var id = mongoose.Types.ObjectId('62000ce8ec9a5e0846196ebb');
    // Asistencia.find({$and:[{fAtencion:{$gt:new Date('2021-12-31')}}, {id_proyecto:'60a10a417146ea10e2ff23d2'}]})
    //     .exec((err, asistencia) => {
    //         console.log('ASISTENCIA',asistencia.length);
    //         for (let item of asistencia){
    //             Asistencia.findOneAndUpdate({_id: item._id}, {id_proyecto: id}).exec((err, usuario) => {
    //                 console.log('UAUSRIO ACTUALIZADO',usuario)
    //             });
    //         }
    // });
    
      
    
});

//======================================================
//      BUSCAR  UNA ASISTENCIA POR UN ID
//======================================================
app.post('/:id',(req, res, next)=>{
    console.log('inicio de creación de asistencia');
    var id =req.params.id;
    var body = req.body;
    Asistencia.find({usuario: body.usuario, id_proyecto: body.proyecto})
        .populate('id_proyecto').populate('cuestionario')
        .exec((err, asistencia) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar las asistencias',
                    err
                });
            };

            res.json({
                ok: true,
                asistencia
            });
        })
    // Asistencia.findById(id, (err, as)=>{
    //     if (err) {
    //         return res.status(500).json({
    //             ok:false,
    //             mensaje: 'Error al encontrar la Asistencia',
    //             erros: err
    //         });
    //     }
    //     if (!as) {
    //         return res.status(400).json({
    //             ok: false,
    //             mensaje: 'La Actuación con  el id'+ id +'no Existe',
    //             errors: {message: 'No existe esa Asistencia'}
    //         })
    //     }

    //     res.status(200).json({
    //         ok: true,
    //         as
    //     })
    // }).populate('Id_Proyecto');
});



app.post('/', async (req, res, next) => {
    console.log('inicio de creación de asistencia');
    console.log('req.body', req.body);
    var body = req.body;


    var asistencia = new Asistencia({
        id_proyecto: body.id_proyecto,
        usuario: body.usuario,
        provincia: body.provincia,
        horas:  body.horas,
        fAtencion: body.fAtencion,
        servicio: body.servicio,
        tipoContinuidad: body.tipoContinuidad,
        tipoAtencion: body.tipoAtencion,
        tipoAsistencia: body.tipoAsistencia,
        tipoAtencion: body.tipoAtencion,
        fRegistro: new Date(),
        observaciones: body.observaciones,
        firmado: body.firmado,
        user: body.user
    });
    if(asistencia.frmado===null || asistencia.frmado===undefined){
        asistencia.firmado= false;
    };
    
    try {
        const asistenciaGuardada = await asistencia.save();
        res.status(200).json({
            success: true,
            message: "Asistencia creada correctamente",
            data: { asistencia: asistenciaGuardada }
        });
    } catch (err) {
        return res.status(400).json({
            ok: false,
            mensaje: ' Error al crear una asistencia',
            errors: err
        });
    }
});


//======================================================
//            ACTUALIZAR UNA ASISTENCIA        
//======================================================

app.put('/', async (req, res) => {
    // console.log('inicio de actualización de asistencia', req.body   );
    let body = req.body;
    if ('fRegistro' in body) delete body.fRegistro;

    let options = { new: true, useFindAndModify: false, upsert: false };

    // Obtener estado anterior
    const asistenciaAntes = await Asistencia.findById(body._id);
    try {
        let asistencia = await Asistencia.findOneAndUpdate({ _id: body._id }, body, options)
            .populate('id_proyecto provincia');

        // Registrar evento de auditoría
        await new AssistanceEvent({
            assistanceId: asistencia._id,
            action: 'update',
            user: body.user, // Ajusta según tu autenticación
            beforeChanges: asistenciaAntes,
            afterChanges: asistencia,
            description: 'Actualización de asistencia'
        }).save();

        res.status(200).json({
            success: true,
            message: "Asistencia modificada correctamente",
            data: { asistencia }
        });
    } catch (err) {
        return res.status(400).json({
            success: false,
            message: "Error al modificar la asistencia",
            error: err
        });
    }
});


//==================================================================
//     ACTUALIZAR EL CAMPO CUESTIONARIO DE UNA ASISTENCIA      
//==================================================================

app.put('/actualizarcampo', (req, res) => {
    
    let body = req.body;
    const opts = {upsert: true}
    (async () => {
        try {
            const asistenciaActualizada = await Asistencia.findOneAndUpdate(
                { _id: body.id },
                { $set: body.campoActualizar },
                opts
            );
            res.status(200).json({
                ok: true,
                asistenciaActualizada
            });
        } catch (err) {
            console.log('error', err)
            return res.status(400).json({
                ok: false,
                mensaje: 'Error al actualizar la asistencia',
                err: err
            });
        }
    })();
});

app.delete('/', async (req, res) => {
    const { _id } = req.body;
    if (!_id) {
        return res.status(400).json({
            success: false,
            message: "Debes enviar el id de la asistencia a eliminar"
        });
    }

    // Opcional: verifica que el usuario tiene permiso para borrar
    // const asistencia = await Asistencia.findById(_id);
    // if (!asistencia || asistencia.user.toString() !== req.user._id) {
    //     return res.status(403).json({
    //         success: false,
    //         message: "No tienes permiso para borrar esta asistencia"
    //     });
    // }

    Asistencia.findByIdAndDelete(_id, (err, asistenciaEliminada) => {
        if (err) {
            return res.status(400).json({
                success: false,
                message: "Error al eliminar la asistencia",
                error: err
            });
        }
        if (!asistenciaEliminada) {
            return res.status(404).json({
                success: false,
                message: "No se encontró la asistencia para eliminar"
            });
        }
        res.status(200).json({
            success: true,
            message: "Asistencia eliminada correctamente",
            data: { asistenciaEliminada }
        });
    });
});

app.put('/delete/:id', async (req, res) => {
    const { id } = req.params;
    if (!id) {
        return res.status(400).json({
            success: false,
            message: "Debes enviar el id de la asistencia a marcar como borrada"
        });
    }

    const asistenciaAntes = await Asistencia.findById(id);
    const asistencia = await Asistencia.findByIdAndUpdate(id, { borrado: true }, { new: true });

    if (!asistencia) {
        return res.status(404).json({
            success: false,
            message: "No se encontró la asistencia para marcar como borrada"
        });
    }

    // Registrar evento de auditoría
    await new AssistanceEvent({
        assistanceId: asistencia._id,
        action: 'delete',
        user: req.user ? req.user._id : null,
        beforeChanges: asistenciaAntes,
        afterChanges: asistencia,
        description: 'Marcado como borrado'
    }).save();

    res.status(200).json({
        success: true,
        message: "Asistencia marcada como borrada correctamente",
        data: { asistencia }
    });
});

module.exports = app;