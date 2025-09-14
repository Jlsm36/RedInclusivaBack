const express = require('express');

const app = express();
// const { verificaToken } = require('../../../middlewares/autenticacion')
let Coliseo = require('../../../models/Proyectos/coliseo/coliseo');

//======================================================
//                  LISTADO DE COLISEO
//======================================================

app.get('/', (req, res) => {
    Coliseo.find({})
        .exec((err, col) => {
            if (err) {
                return res.status(500).json({
                    ok: false,
                    mensaje: 'Error al cargar los pb',
                    err
                });
            };

            res.json({
                ok: true,
                col
            });
            console.log('TOTAL LCOLISEO LEIDO',col.length)
        })
});

//======================================================
//                  BORRAR ACTUACIONES COLISEO
//======================================================

app.delete('/', (req, res) => {
    console.log('HA ENTRADO BORRAR');
    Coliseo.deleteMany({},(err, pbDb) => {
        if (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Ha surgido un error al tratar de crear una nueva actuacion Marco',
                err
            });
        };
    });
});


//======================================================
//           REGISTRO NUEVA ACTUACION COLISEO
//======================================================

app.post('/', (req, res) => {
    let body = req.body;
    var i = 0;
    var v = 0;
    for (let item of req.body) {
        let options = {new: true, upsert: true, useFindAndModify: false};
        Coliseo.findOneAndUpdate({Actuacion:item.Actuacion},item,options).exec((err, audiences) => {
                    if (err) {console.log('error'),err}
                });
        i = i + 1
        // if (i >=body.length){
        //     console.log('SE TERMINO')
        // }
    } 
});

module.exports = app;