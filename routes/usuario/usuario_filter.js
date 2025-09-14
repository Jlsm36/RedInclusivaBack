const express = require('express');
var mongoose = require('mongoose')

const app = express();
const { verificaToken } = require('../../middlewares/verificaToken')
const  filtrarPorPrivilegios  = require('../../middlewares/filtrarPorPrivilegios');
let Usuario = require('../../models/usuario/usuarios');
const provincia = require('../../models/localizacion/provincia');
const municipio = require('../../models/localizacion/municipio');
const proyecto = require('../../models/proyecto/proyecto');

//========================================================================================================
//      Realmente es un get camuflado. 
//      ESTO LO UTILIZAREMOS PARA HACER LAS BUSQUEDAS POR FILTROS QUE NOS LLEGA DESDE EL FRONT
//========================================================================================================

app.put('/', verificaToken, filtrarPorPrivilegios, async (req, res) => {
    console.log("*** Hemos entrado en filtros", req.body);
    const body = req.body;



    // TODO: Se podria hacer que si esta fuera del los permisos devolviera un aviso para decir que ese usuario no esta bajo sus privilegios y necesita autorizacion
    if (body.searchTerm !== undefined && body.searchTerm !== '') { 
        return buscarPorTermino(body.searchTerm, res, req.privilegiosFiltro); // filtrarPorPrivilegios nos devuelve privilegiosFiltro que es un objeto con los privilegios del usuario
    } else {
        // Combina el filtrado permitido con los privilegios
        let filtroFinal = { ...filtrarCamposPermitidos(body).filtrado };
        // filtroFinal = { ...construirFiltroUsuarios(filtroFinal, req.privilegiosFiltro) };
        // console.log('Filtro final:', filtroFinal);
        // console.log('********** Filtro final con privilegios:', filtroFinal);
        return aplicarPrivilegios(filtroFinal, res, req.privilegiosFiltro);
    }

    // if (body.searchTerm !== undefined && body.searchTerm !== '') {
    //     return buscarPorTermino(body.searchTerm, res);
    // } else {
    //     return buscarPorAtributos(filtrarCamposPermitidos(body).filtrado, res);
    // }
});


//============--- FUNCIONES DE BÚSQUEDA ---==============================================================

/** Busca usuarios por un término específico que nos viene del campo de búsqueda del front.
 * Puede ser un dni o un nombre el cual lo compararemos con  el atributo noombrecompletonoramalizado de la bbdd
 * @param {string} searchTerm - El término de búsqueda.
 * @param {object} res - El objeto de respuesta de Express.
 */
async function buscarPorTermino(searchTerm, res, privilegiosFiltro) {
    console.log('Hemos entrado en la funcion buscarPorTerminio Comprobando el campo de búsqueda:', searchTerm);
    try {
        const resultado = comprobarSearch(searchTerm);
        console.log('Resultado de la comprobación:', resultado);
        let query = {};
        if (resultado.tipo === 'nombreCompletoNormalizado') {
            // Búsqueda parcial, insensible a mayúsculas/minúsculas
            const raw = resultado.valor || "";
            const tokens = raw.trim().split(/\s+/).filter(Boolean);
            query['nombreTokens'] = { $all: tokens };
        } else {
            // Búsqueda exacta para dni
            query[resultado.tipo] = resultado.valor;
        }
        // Añade los privilegios al query
        // query = { ...query, ...privilegiosFiltro.provincia }; // Solo aplicamos a la provincia y no a los proyectos
        if (privilegiosFiltro.provincia) {
            query.provincia = privilegiosFiltro.provincia;
        }
        console.log('Privilegios de filtro:', privilegiosFiltro);

        console.log('Query para búsqueda por término:', query);

        let usuarios = await Usuario.find(query)
            .populate('proyecto')
            .populate('provincia')
            .populate('municipio');

        usuarios.sort((a, b) => {
            const munA = a.municipio?.municipio || '';
            const munB = b.municipio?.municipio || '';
            if (munA < munB) return -1;
            if (munA > munB) return 1;
            return 0;
        });
        console.log('Usuarios encontrados:', usuarios.length);

        return res.json({
            success: true,
            message: "Búsqueda por término realizada correctamente",
            data: usuarios
        });
    } catch (err) {
        return res.status(400).json({
            success: false,
            message: err.message,
            data: []
        });
    }
}

async function aplicarPrivilegios(filtrado, res, privilegiosFiltro) {
    console.log('!!!!!!!!  Hemos entrado en filtros con atributos, el filtrado sería:', filtrado);
    // console.log('Privilegios de filtro:', privilegiosFiltro);

    // Validar provincia para evitar manipulen el envio de la provincia
    if (filtrado.provincia && privilegiosFiltro.provincia) {
        const autorizadas = privilegiosFiltro.provincia.$in.map(id => id.toString());
        if (!autorizadas.includes(filtrado.provincia.toString())) {
            return res.status(403).json({
                success: false,
                message: 'No tienes privilegios para consultar esa provincia',
                data: []
            });
        }
    }
    // Validar proyecto
    // if (filtrado.proyecto && privilegiosFiltro.proyecto) {
    //     const autorizados = privilegiosFiltro.proyecto.$in.map(id => id.toString());
    //     if (!autorizados.includes(filtrado.proyecto.toString())) {
    //         return res.status(403).json({
    //             success: false,
    //             message: 'No tienes privilegios para consultar ese proyecto',
    //             data: []
    //         });
    //     }
    // }

    // Si no hay filtro concreto, aplica el filtro de privilegios
    let query = { ...filtrado };
    if (!filtrado.provincia && privilegiosFiltro.provincia) {
        query.provincia = privilegiosFiltro.provincia;
    }
    // if (!filtrado.proyecto && privilegiosFiltro.proyecto) {
    //     query.proyecto = privilegiosFiltro.proyecto;
    // }

    //     const filtro = {
    //     provincia: privilegiosFiltro.provincia,
    //     proyecto: { proyectoMatch: { activo: true } }
    // };
    const filtro = await construirFiltroUsuarios(res, filtrado, privilegiosFiltro);
    if (filtro === undefined) return;

    console.log("");

    console.log("")
    // query = { ...query, filtro };
    // console.log('Query enviada a construirFiltroUsuarios ::', query);
    // console.log("--------------------------------------")
    // console.log("")
    // console.log("--------------------------------------")
    // console.log('Match para proyecto:', proyectoMatch);
    // console.log("--------------------------------------")
    console.log("")
    console.log("--------------------------------------")
    console.log('Filtro que se aplica:', filtro);
    console.log("--------------------------------------")


    try {
        let usuarios = await Usuario.find(filtro)
            .populate('proyecto')
            .populate('provincia')
            .populate('municipio');

        usuarios.sort((a, b) => {
            const munA = a.municipio?.municipio || '';
            const munB = b.municipio?.municipio || '';
            if (munA < munB) return -1;
            if (munA > munB) return 1;
            return 0;
        });
        console.log('Usuarios encontrados:', usuarios.length);

        return res.json({
            success: true,
            message: "Usuarios filtrados correctamente",
            data: usuarios
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Error al cargar los Usuarios con el filtro recibido',
            errors: err
        });
    }
}







// ****************************************************
//                FUNCIONES AUXILIARES
// **************************************************
const comprobarSearch = (search) => {
    console.log('Comprobando el campo de búsqueda:', search);
    if (typeof search !== 'string' || search.trim() === '') {
        throw new Error('El campo de búsqueda no es válido');
    }

    // Eliminar espacios al principio y final, pasar a mayúsculas
    // let valor = search.trim().toUpperCase();

    // // Eliminar acentos y caracteres especiales
    // valor = valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    // // Solo dejar letras, números y espacios
    // valor = valor.replace(/[^A-Z0-9 ]/g, "");

    let valor = search.trim().normalize('NFD')
        // Restaurar ñ/Ñ antes de quitar diacríticos
        .replace(/n\u0303/g, 'ñ')
        .replace(/N\u0303/g, 'Ñ')
        // Quitar acentos/diacríticos
        .replace(/[\u0300-\u036f]/g, '')
        // Pasar a mayúsculas (números no se afectan)
        .toUpperCase()
        // Reducir espacios
        .replace(/\s+/g, ' ')
        .trim();

    console.log('Valor normalizado:', valor);



    // Comprobar DNI (8 números y una letra)
    if (/^\d{8}[A-Z]$/.test(valor)) {
        return { tipo: 'dni', valor };
    }

    // Comprobar NIE (X, Y, Z seguido de 7 números y una letra)
    if (/^[XYZ]\d{7}[A-Z]$/.test(valor)) {
        return { tipo: 'dni', valor }; // NIE tratado como DNI
    }

    // Comprobar nombre (solo letras y espacios, mínimo 2 letras)
    if (/^[A-ZÑ ]{3,}$/.test(valor)) {
        return { tipo: 'nombreCompletoNormalizado', valor };
    }

    throw new Error('El campo de búsqueda no es válido');
};

//Controlar lo que nos viene por el body para evitar la inyeccion de datos          

function filtrarCamposPermitidos(body) {
    const allowedFieldsObjectId = ['provincia', 'proyecto', 'municipio'];
    const allowedFieldsString = ['dni', 'nombreCompletoNormalizado'];
    const filtrado = {};
    const eliminados = [];
    // Si es todos eliminar y entrará a jugar por defecto los filtros autorizados
    if (body.proyecto == 'TODOS') delete body.proyecto;
    if (body.provincia == 'TODAS') delete body.provincia;
    if (body.municipio == 'TODOS') delete body.municipio;

    allowedFieldsObjectId.forEach(key => {
        if (body[key]) {
            // Si el valor es un código especial, lo aceptamos tal cual
            if (["ACTIVOS", "NINGUNO", "SIN_ACTIVO"].includes(body[key])) {
                filtrado[key] = body[key];
            } else if (mongoose.Types.ObjectId.isValid(body[key])) {
                filtrado[key] = body[key];
            } else {
                eliminados.push(key);
            }
        }
    });

    allowedFieldsString.forEach(key => {
        if (body[key]) {
            if (typeof body[key] === 'string' && body[key].trim() !== '') {
                filtrado[key] = body[key];
            } else {
                eliminados.push(key);
            }
        }
    });

    // Si hay campos no válidos, puedes devolver un warning o rechazar la petición
    console.log('Campos eliminados:', eliminados);
    console.log('Filtrado final:', filtrado);
    if (eliminados.length > 0) {
        console.warn('Se eliminaron campos no válidos:', eliminados);
    }
    return { filtrado, eliminados };
};

async function construirFiltroUsuarios(res, queryFront, privilegiosFiltro) {
    let filtro = {};
    // if (privilegiosFiltro.provincia) {
    //     filtro.provincia = privilegiosFiltro.provincia;
    // }
    // ['municipio', 'dni', 'nombreCompletoNormalizado'].forEach(key => {
    //     if (queryFront[key]) filtro[key] = queryFront[key];
    // });

    // Lógica especial para el campo proyecto (array)
    if (queryFront.proyecto) {
        if (mongoose.Types.ObjectId.isValid(queryFront.proyecto)) {
            filtro.proyecto = queryFront.proyecto;
        } else if (queryFront.proyecto === "ACTIVOS") {
            filtro = await filtrarPorActivos(filtro);
        } else if (queryFront.proyecto === "SIN_ACTIVO") {
            filtro = await filtrarPorNoActivos(filtro);
        } else if (queryFront.proyecto === "NINGUNO") {
            filtro.proyecto = { $eq: [] };
        }
    } else if (privilegiosFiltro.proyecto) {
        filtro.proyecto = privilegiosFiltro.proyecto; //
    }
    const filtrofinal = { ...queryFront, ...privilegiosFiltro, ...filtro }; // añadimos al filtro final el filtro ya limpio, mas los privilegios mas el filtro resultante

    return filtrofinal;
};

async function filtrarPorActivos(filtro) {

    const proyectosActivos = await proyecto.find({ activo: true }).select('_id').lean();
    const proyectosActivosIds = proyectosActivos.map(p => p._id);
    filtro.proyecto = { $in: proyectosActivosIds };
    return filtro;

};


async function filtrarPorNoActivos(filtro) {

    const proyectosActivos = await proyecto.find({ activo: true }).select('_id').lean();
    const proyectosActivosIds = proyectosActivos.map(p => p._id);
    filtro.proyecto = { $nin: proyectosActivosIds };
    return filtro;

};

function detectarCamposNoPermitidos(body) {
    const allowedFields = ['provincia', 'proyecto', 'municipio', 'dni', 'nombreCompletoNormalizado', 'searchTerm'];
    return Object.keys(body).filter(key => !allowedFields.includes(key));
}




// TODO: A comprobar el tema de las firmas
//************************************************ */

// app.put('/filtro-proyecto-no-firmado', async (req, res) => {
//     console.log('************************* PUT /filtro-proyecto-no-firmado - Filtrando usuarios por provincia y proyecto');
//     console.log('Request body:', req.body);
//     try {
//         const { provincia, proyecto } = req.body;
//         if (!provincia || !proyecto) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Faltan provincia o proyecto en la petición'
//             });
//         }

//         const usuarios = await Usuario.find({
//             provincia: provincia,
//             proyecto: { $in: [proyecto] },
//             'proyectosFirmados.proyecto_id': { $nin: [proyecto] }
//         })
//             .populate('proyecto')
//             .populate('provincia')
//             .populate('municipio');

//         usuarios.sort((a, b) => {
//             if (a.municipio.municipio < b.municipio.municipio) return -1;
//             if (a.municipio.municipio > b.municipio.municipio) return 1;
//             return 0;
//         });

//         res.json({
//             success: true,
//             message: "Usuarios filtrados correctamente",
//             data: { usuarios, total: usuarios.length }
//         });
//     } catch (err) {
//         res.status(500).json({
//             success: false,
//             message: 'Error al filtrar usuarios',
//             errors: err
//         });
//     }
// });




//         ANTIGUO



// app.put('/', async (req, res) => {
//     console.log("*** Hemos entrado en filtros", req.body);
//     const body = req.body;
//     if (body.searchTerm){
//         // body.comprobarSearch(body.searchTerm);
//         body[comprobarSearch(body.searchTerm).tipo] = comprobarSearch(body.searchTerm).valor;
//         console.log('Filtro resultante:', body);
//         delete body.searchTerm;
//     }
//     let query = controlarBody(body).filtrado;
//     if (controlarBody(body).eliminados.length > 0) {
//         console.warn('Se eliminaron campos no válidos:', controlarBody(body).eliminados);
//          return res.status(200).json({
//             success: true,
//             message: "Se han detectado atributos no permitidos en la consulta. Si vuelve a intentarlo, su usuario será bloqueado.",
//             data: []
//         });
//     }
//     try {
//         let usuarios = await Usuario.find(query)
//             .populate('proyecto')
//             .populate('provincia')
//             .populate('municipio');
//         usuarios.sort((a, b) => {
//             const munA = a.municipio?.municipio || '';
//             const munB = b.municipio?.municipio || '';
//             if (munA < munB) return -1;
//             if (munA > munB) return 1;
//             return 0;
//         });

//         console.log('Usuarios filtrados:', usuarios.length);
//         res.json({
//             success: true,
//             message: "Usuarios filtrados correctamente",
//             data: usuarios
//         });
//     } catch (err) {
//         return res.status(500).json({
//             success: false,
//             message: 'Error al cargar los Usuarios con el filtro recibido',
//             errors: err
//         });
//     }
// });

module.exports = app;