const express = require('express');

const app = express();
// const { verificaToken } = require('../../../middlewares/autenticacion')
let Pb = require('../../../models/Proyectos/pb/pb');
let ComentariosPb = require('../../../models/Proyectos/pb/comentario');
let Usuario = require('../../../models/user/user')

//======================================================
//         LISTADO DE TODAS LAS ACTUACIONES PB
//======================================================

app.get('/', (req, res) => {
    console.log('HA ENTRADO get');
    Pb.find({})
        .populate('comentarios')
        .exec((err, pb) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar los pb',
                    err
                });
            };

            res.json({
                ok: true,
                pb
            });
        })
});

//======================================================
//      BUSCAR  UN PB  POR ID
//======================================================
app.get('/:id',(req, res, next)=>{
    var id =req.params.id;
    Pb.findById(id, (err, pb)=>{
        if (err) {
            return res.status(500).json({
                ok:false,
                mensaje: 'Error al encontrar la Actuación',
                erros: err
            });
        }
        if (!pb) {
            return res.status(400).json({
                ok: false,
                mensaje: 'La Actuación con  el id'+ id +'no Existe',
                errors: {message: 'No existe una CamaActuaciónda'}
            })
        }

        res.status(200).json({
            ok: true,
            pb
        })
    }).populate({
        path: "comentarios",
        model: ComentariosPb,
        populate: [
          {
            path: "usuario",
            model: Usuario
          }
        ]
      });
});


//======================================================
//                  BORRAR ACTUACIONES PB
//======================================================

// app.delete('/', (req, res) => {
//     console.log('HA ENTRADO BORRAR PB');
//     Pb.deleteMany({},(err, pbDb) => {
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
//           REGISTRO NUEVA ACTUACION PB
//======================================================

app.post('/', (req, res) => {
    let body = req.body;
    console.log('HA ENTRADO EN INSERTAR PB', body.length);
    //===============================================================
//           REGISTRO Y ACTUALIZACION DE TRANSPORTE
//===============================================================


    // EN PRIMER LUGAR ACTUALIZAMOS TODOS LOS REGISTROS A AVTIVO = FALSE
    // pARA QUE LOS ANTIGUOS YA CERRADOS LOS MANTENGA EN FALSE Y LUEGO ACTIVAREMOS LOS QUE AUN SIGUEN CONTANDO PARA TESA
    // QUE VIENEN EN  LA IMPORTACION DEL ARCHIVO
    Pb.updateMany({}, {activo: false}, {multi: true}).exec((err, actualizado) => {
        if(err){
            return
        }
        // una vez actualizado todos los registros a false actualizamos los registros que vienen en la req y los activamos.
        // Los que no están activados se entiende como cerrados
        for (let item of req.body) {
            item.activo=true; // Por defecto activamos todo los que nos viene en el archivo de Tesa, el resto se consideran cerrados y por eso se quedan con activo false
            let options = {new: true, upsert: true, useFindAndModify: false};
            Pb.findOneAndUpdate({orden_atlas:item.orden_atlas},item,options).exec((err, audiences) => {
                        if (err) {console.log('error'),err}
            });
        }
    });


    // let pb = new Pb({
    //     atlas: body.orden_atlas,
    //     administrativo: body.administrativo,
    //     provincia: body.provincia,
    //     agrupacion_ipe: body.agrupacion_ipe,
    //     cliente: body.cliente,
    //     empresa_colaboradora: body.empresa_colaboradora,
    //     actuacion: body.Actuacion,
    //     titulo_sgipe: body.titulo_sgipe,
    //     fases: body.fases,
    //     tipo_circuito: body.tipo_circuito,
    //     motivo_Incidencia_Atlas: body.motivo_Incidencia_Atlas,
    //     unidades_Responsables: body.unidades_Responsables,
    //     clasificacion_ipe:body.clasificacion_ipe,
    //     fecha_prevista:body.fecha_prevista,
    //     dias_restan:body.dias_restan,
    // });
    // console.log(body)
    




    // Pb.insertMany(body,(err, resp) => {console.log('insertado')})




        // pb.save((err, pbDb) => {
        //     if (err) {
        //         return res.status(500).json({
        //             ok: false,
        //             mensaje: 'Ha surgido un error al tratar de crear una nueva actuacion Marco',
        //             err
        //         });
        //     };
    
        //     res.status(201).json({
        //         ok: true,
        //         body: pbDb,
        //         mensaje: 'Insertado correctamente'
        //         // mensaje: `La propuesta: ${propuesta.contacto}, se registro exitosamente`
        //     });
        // });

     
});

module.exports = app;