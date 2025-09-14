const express = require('express');

// IMPORTAMOS LOS MODELOS
var Municipio = require('../../models/localizacion/municipio');

// PARA VERIFICAR TOKEN Y CAPTAR USUARIO
const { verificaToken } = require('../../middlewares/autenticacion')

var app = express();

//======================================================
//                OBTENER TODOS LAS MUNICIPIOS
//======================================================

app.get('/', (req, res, next) => {
    console.log('*******GET / - Obteniendo todos los municipios' , req.params);

    (async () => {
        try {
            const municipio = await Municipio.find({});
            const conteo = await Municipio.collection.countDocuments({});
            res.status(200).json({
                success: true,
                message: "Se han enviado todos los municipios",
                data: municipio
            });
        } catch (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Error cargando Provincias',
                errors: err
            });
        }
    })();
});

//======================================================
//      BUSCAR  MUNICIPIO SEGUN ID DE PROVINCIA
//======================================================

app.get('/:id', async (req, res, next) => {
    console.log('*******GET /:id - Buscando municipios por provincia con ID:', req.params.id);
    const id = req.params.id;
    try {
        const municipios = await Municipio.find({ provincia: id });
        const conteo = municipios.length;
        if (!municipios || conteo === 0) {
            return res.status(404).json({
                success: false,
                message: 'No existen municipios para la provincia con el id ' + id,
                data: []
            });
        }
        res.status(200).json({
            success: true,
            message: "Municipios encontrados correctamente",
            data: municipios
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Error al encontrar municipios',
            data: { municipios: [], total: 0 },
            errors: err
        });
    }
});


//======================================================
//                CREAR UN NUEVO MUNICIPIO
//======================================================

// app.post('/', verificaToken, (req, res, next) => {
//     var body = req.body;


//     var municipio = new Municipio({
//         nombre: body.nombre,
//         provincia: body.provincia,
//         activo: body.activo,
//     });


//     municipio.save((err, municipioGuardado) => {

//         if (err) {
//             return res.status(400).json({
//                 ok: false,
//                 mensaje: ' Error al crear municipio',
//                 errors: err
//             });
//         }

//         res.status(200).json({
//             ok: true,
//             municipio: municipioGuardado
//         });

//     });
// });

//======================================================
//                ACTUALIZAR UN  MUNICIPIO
//======================================================

// app.put('/:id', verificaToken, (req, res, next) => {
//     var id = req.params.id;
//     var body = req.body;


//     Provincia.findById(id, (err, municipio) => {

//         if (!municipio) {
//             return res.status(400).json({
//                 ok: false,
//                 mensaje: ' El provincia con el id' + id + ' no existe ',
//                 errors: { mesage: 'No existe un provincia con ese ID' }
//             });
//         }

//         if (err) {
//             return res.status(500).json({
//                 ok: false,
//                 mensaje: ' Error al buscar provincia',
//                 errors: err
//             });
//         }


//         municipio.nombre = body.nombre;
//         municipio.activo = body.activo;
//         municipio.provincia = body.provincia;


//         municipio.save((err, municipioGuardado) => {
//             if (err) {
//                 return res.status(400).json({
//                     ok: false,
//                     mensaje: ' Error al actualizar promunicipiovincia',
//                     errors: err
//                 });
//             }
//             res.status(201).json({
//                 ok: true,
//                 municipio: municipioGuardado

//             });
//         });


//     });
// });



//======================================================
//      BUSCAR  MUNICIPIO SEGUN ID DE PROVINCIA
//======================================================

// app.get('/:id', verificaToken, (req, res, next) => {


//     var id = req.params.id;
//     Municipio.find({ provincia: id })
//         .exec((err, municipios) => {
//             if (err) {
//                 return res.status(500).json({
//                     ok: false,
//                     mensaje: 'Error al encontrarmunicipios',
//                     erros: err
//                 });
//             }
//             if (!municipios) {
//                 return res.status(400).json({
//                     ok: false,
//                     mensaje: 'El pais con  el id' + id + 'no Existe',
//                     errors: { message: 'No existe ese municipio' }
//                 })
//             }

//             res.status(200).json({
//                 ok: true,
//                 municipios: municipios
//             })
//         })
// });



module.exports = app;