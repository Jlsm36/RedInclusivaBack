const express = require('express');

const app = express();
// const { verificaToken } = require('../../../middlewares/autenticacion')
let ComentariosPb = require('../../../models/Proyectos/pb/comentario');
let Pb = require('../../../models/Proyectos/pb/pb')

//======================================================
//                  BUSCAR UN COMENTARIO
//======================================================

// app.get('/', (req, res) => {
//     console.log('HA ENTRADO GET COMENTARIO');
//     id=resp.body._id
//     ComentariosPb.find({id:_id})
//         .exec((err, pb) => {
//             if (err) {
//                 return res.status(500).json({
//                     ok: false,
//                     mensaje: 'Error al cargar los pb',
//                     err
//                 });
//             };

//             res.json({
//                 ok: true,
//                 pb
//             });
//         })
// });

//======================================================
//           REGISTRO NUEVO COMENTARIO
//======================================================

app.post('/', (req, res) => {
    let body = req.body;
    let comentario = new ComentariosPb({
        atlas: body.item._id,
        usuario: body.usuario,
        fecha: fecha(),
        fechaNota: new Date(),
        comentario: body.nota,
        prevision: body.prevision || null,
    });

    // console.log(comentario.fechaNota.toLocaleTimeString('es-ES')); // Nos da la hora
    // console.log(comentario.fechaNota.toLocaleDateString('es-ES')); // Nos da la fecha
    // console.log(comentario.prevision.toLocaleTimeString('es-ES')); // Nos da la hora
    // console.log(comentario.prevision.toLocaleDateString('es-ES').toString()); // Nos da la fecha
    // var fechaPrev = comentario.prevision.toLocaleDateString('es-ES').toString();
    // console.log('LA FECHA QUE VAMOS A IONRODUCIR ES:',body.prevision);

    // ComentariosPb.insert(comentario,(err, resp) => {console.log('insertado')})
    comentario.save((err, resp) => {
        if (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Ha surgido un error al tratar de crear el comentario',
                err
            });
        };
        let options = {new: true, upsert: true, useFindAndModify: false};

        //PAra evitar error por si nos viene indefinido
        if(body.prevision && body.prevision !=''){
            // var fechaPrev = comentario.prevision.toLocaleDateString('es-ES',{ year: 'numeric', month: '2-digit', day: '2-digit' }).toString();
            var fechaPrev = comentario.prevision
        }else{var fechaPrev=''}
        console.log('LA FECHA QUE VAMOS A IONRODUCIR ES:',fechaPrev);
        // console.log('LA FECHA QUE VAMOS A IONRODUCIR ES:',CalcularSemana(fechaPrev));
        // Ojo, tenemos que ir insertando los id
        Pb.findOneAndUpdate({_id:body.item._id},{ $set:{FechaPrevision:calcularfecha(fechaPrev), Prevision: CalcularSemana(fechaPrev) },$push:{comentarios:resp._id}},options).exec((err, respuesta) => {
            if (err) {
                console.log('No lo hemos encontrado',err);
                // falta por programar el borrado del comentario actualmente insertado
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Ha surgido un error al tratar de crear el comentario',
                    err
                });
            };
            if(!respuesta){
                // falta por programar el borrado del comentario actualmente insertado
            }else{
                if(resp){
                    res.status(201).json({
                        ok: true,
                        comentario: resp,
                        mensaje: `El comentario y la inserccion se registro exitosamente`
                    });
                }
            }
        });
    })
});

module.exports = app;


function fecha(){
let fecha   = new Date();
var day     = fecha.getDate();
let month   = fecha.getMonth() +1
let year    = fecha.getFullYear();
let hora    = fecha.getHours();
let minutos = fecha.getMinutes();
let segundos= fecha.getSeconds();
if(day < 10){
    day = `0${day}`
    console.log('HA ENTRADO EN DIA MENOR DE 10')
  }else{
    day =`${day}`
  }

if(month < 10){
  console.log(`${day}-0${month}-${year} ${hora}:${minutos}:${segundos}`)
    return `${day}-0${month}-${year} ${hora}:${minutos}:${segundos}`
  }else{
    return`${day}-${month}-${year} ${hora}:${minutos}:${segundos}`
  }

}

function CalcularSemana(dt){
    // console.log('**************************la fecha que viene es:', dt)
    if(dt==='' || dt==undefined ||dt == null){
        // console.log('***** Ha entrado en return vacio:', dt)
        return ''
    }



    // let date= new Date(dt.split('/').reverse().join());
    let date= new Date(dt);
    
    // dt = new Date();
    
    var tdt = new Date(date.valueOf());
    var dayn = (date.getDay() + 6) % 7;
    tdt.setDate(tdt.getDate() - dayn + 3);
    var firstThursday = tdt.valueOf();
    var tdt1=tdt.setMonth(0, 1);
    // console.log('el año', date.getFullYear())
     if (tdt.getDay() !== 4) 
       {
         tdt1=tdt.setMonth(0, 1 + ((4 - tdt.getDay()) + 7) % 7);
        }
    let semana= 1 + Math.ceil((firstThursday - tdt1) / 604800000);
    let mes=  date.getMonth()+1;
    let year=date.getFullYear();
    console.log('la fecha que vasmos a retornar es:','W-'+ semana.toString() + '-' + mes.toString() + '-'+ year.toString())
    return 'W-'+ semana.toString() + '-' + mes.toString() + '-'+ year.toString()
    
  }

  function calcularfecha(date){
    if(date=='' || date== undefined){return ''};
      var dia  =  date.getDate();
      if(dia < 10){dia=`0${dia}`} 
      let mes  =  date.getMonth()+1;
      let year =  date.getFullYear();
      if(mes < 10){
        console.log(`${dia}/0${mes}/${year}`)
        return `${dia}/0${mes}/${year}`
      }else{
        return`${dia}/${mes}/${year}`
      }
      
    //   console.log('la fecha que vasmos a retornar para guardar es:', dia.toString() + "/" + mes.toString() +"/" + year.toString())
    // return dia.toString() + "/" + mes.toString() +"/" + year.toString()
  }




// function prevision(prev){
//     let fecha   = new Date();

// }