const express = require('express');
// ==========Para controlar los Emails  ======
// instalamos npm install nodemailer
const nodemailer = require("nodemailer");
//==========================

const app = express();
// const { verificaToken } = require('../../../middlewares/autenticacion');


//====================================================================
//                  ENVIO CORREOS MARCO
//====================================================================

app.post('/', async (req, res) => {
  console.log('HA ENTRADO EN EMAIL')
    let body = req.body;
    console.log('destinatarios:', body.destinatarios)
    let html= body.plantillahtm;
    let subject= body.asunto;
    let cc = body.cc;
    let para = body.destinatarios;
   

    // Configurar Email.
    let transporter = nodemailer.createTransport({
        host: "smtp.office365.com",
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
        // user: 'jose.sanchez@dominion.es', // generated ethereal user
        // pass: 'Josepepi36', // generated ethereal password
        user: 'jlsanchezmontejo@comfica.com', // generated ethereal user
        pass: 'Adivinala2020', // generated ethereal password
        },
        tls:{
          rejectUnauthorized: false
        }
    });

    let mailOptions={
      // from: '"Autómata Marco 👻" <jose.sanchez@dominion.es>', // sender address
      from: '"👻 Autómata 👻" <jlsanchezmontejo@comfica.com>', // sender address
      to: para,//"jose.sanchez@dominion.es, jlsanchezmontejo@comfica.com", // list of receivers
      cc: cc,
      subject: subject, //"PROYECTO MARCO ✔", // Subject line
      text: "Correo enviado desde automata", // plain text body
      html: html
    }
    // send mail with defined transport object
  let info = await transporter.sendMail(mailOptions, function(error, info){
    if(error){
        return res.send(error);
    }
     
    return res.status(201).json({
               ok: true,
               mensaje: `Email Enviado`
           });
}); 

  // console.log('Mensage enviado !!!', info.messageId);

  res.send('email recibido');



    // let propuesta = new Propuesta({
    //     contacto: body.contacto,
    //     telefono: body.telefono,
    //     email: body.email,
    //     comunidad: body.comunidad,
    //     inmueble: body.inmueble,
    //     superficie: body.superficie,
    //     localidad: body.localidad,
    //     direccion: body.direccion,
    //     numero: body.numero,
    //     pisoyletra: body.pisoyletra,
    //     fechaEntrada: body.fechaEntrada,
    // });

    // propuesta.save((err, marcoDB) => {
    //     if (err) {
    //         return res.status(500).json({
    //             ok: false,
    //             mensaje: 'Ha surgido un error al tratar de crear una nueva actuacion Marco',
    //             err
    //         });
    //     };

    //     res.status(201).json({
    //         ok: true,
    //         propuesta: marcoDB,
    //         mensaje: `La propuesta: ${propuesta.contacto}, se registro exitosamente`
    //     });
    // });
});

module.exports = app;