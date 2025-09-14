// TODO: Implementar la lógica para guardar los proyectos pertenecientes al usuario

const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Usuario = require('../../models/usuario/usuarios');
const  InclusiveUserProject  = require('../../models/inclusiveUserProject/inclusiveUserProject');
const  verificaToken  = require('../../middlewares/verificaToken');

// POST /usuario/inclusive-user-project
router.post('/', verificaToken, async (req, res) => {
    const mensajes = [];
    try {
        const { projectId, inclusiveUserId, tenantId } = req.body;

        // Validaciones básicas
        if (!projectId || !inclusiveUserId || !tenantId) {
            mensajes.push('Faltan projectId, inclusiveUserId o tenantId');
            return res.status(400).json({ success: false, message: mensajes });
        }
        if (!mongoose.Types.ObjectId.isValid(projectId) || !mongoose.Types.ObjectId.isValid(inclusiveUserId)) {
            mensajes.push('projectId o inclusiveUserId no son ObjectId válidos');
            return res.status(400).json({ success: false, message: mensajes });
        }


        const usuario = await Usuario.findById(inclusiveUserId); // Hacemos una búsqueda directa por ID

        // si no se encuentra el usuario o no tiene el rol adecuado retornamos error 404
        if (!usuario) {
            mensajes.push('Usuario no encontrado');
            return res.status(404).json({ success: false, message: mensajes });
        }

        // Verificamos si el usuario ya tiene el proyecto y devolvemos error 400 caso de tenerlo evitando así duplicados

        if (usuario.proyecto.some(p => p.equals(projectId))) {
            mensajes.push('El usuario ya tiene asignado este proyecto.');
            return res.status(400).json({ success: false, message: mensajes });
        }

        // ---------------------  INICIO DE RETROALIMENTACION  -------------------------------------------
        // ---- Parte que lo dejamos por retrocompatibilidad con el sistema antiguo ----
        // -----------------------------------------------------------------------------
        // Si hemos pasado los distintos controles, procedemos a añadir el proyecto al array de proyectos del usuario
        
        try {
            usuario.proyecto.push(projectId);
            await usuario.save();
            mensajes.push('Proyecto añadido provisionalmente al usuario.');
        } catch (err) {
            mensajes.push('Error al guardar el usuario con el nuevo proyecto.');
            return res.status(500).json({ success: false, message: mensajes, errors: err });
        }
        // ------------------------ FIN DE LA RETROALIMENTACION --------------------------






        // -----   Ahora gestionamos la relación en la nueva colección InclusiveUserProject  -----
        // 2. Crear o actualizar la relación en InclusiveUserProject
        const existProject = await InclusiveUserProject.find({ inclusiveUserId: inclusiveUserId, projectId: projectId }); // buscamos si el usuarioya tiene un proyecto con ese ID

        let relation; // para guardar la relación creada o encontrada

        // Con findOneAndUpdate y $setOnInsert nos aseguramos de no duplicar la relación
        // si ya existe, no se crea una nueva, si no que se devuelve la existente
        if(request.file) relation = await handleRelationWithPdf({ req, usuario, projectId, tenantId, mensajes });

        if (!request.file && firmadoAt)  relation = await handleRelationWithSignatureDateWithoutOtherSignatureMethods({ req, usuario, projectId, tenantId, firmadoAt, mensajes });

        if (!request.file && !firmadoAt) relation = await handleRelationWithoutPdfAndWithoutSignature({ req, usuario, projectId, tenantId, mensajes });
        
        
 
        return res.status(200).json({
            success: true,
            message: mensajes,
            usuario,
            relation
        });

    } catch (err) {
        mensajes.push('Error inesperado al procesar la relación usuario-proyecto.');
        res.status(500).json({ success: false, message: mensajes, errors: err });
    }
});


// --------------------------------------------------------------------------------------
//          MANEJO DE LA LÓGICA SI -- VIENE SIN ARCHIVO Y SIN FECHA DE FIRMA           --
//    Es decir, ni PDF ni fecha de la firma física ni ningún otro método de firma.     --
// --------------------------------------------------------------------------------------
async function handleRelationWithoutPdfAndWithoutSignature({ req, usuario, projectId, tenantId, mensajes }) {
    let relation;
    try {
        relation = await InclusiveUserProject.findOneAndUpdate(
            { tenantId, inclusiveUserId: usuario._id, projectId },
            {
                $setOnInsert: {
                    tenantId,
                    inclusiveUserId: usuario._id,
                    projectId,
                    state: 'pending',
                    signature: {
                        method: 'none',
                        signedAt: null,
                        signedBy: null,
                        pdf: null,
                        external: null,
                        note: null
                    },
                    createdBy: req.usuario._id,
                    updatedBy: req.usuario._id
                }
            },
            { upsert: true, new: true }
        );
        mensajes.push('Relación usuario-proyecto registrada como pendiente, sin firma ni PDF.');
    } catch (err) {
        mensajes.push('Error al registrar la relación pendiente en InclusiveUserProject.');
        throw err;
    }

    // Devuelve siempre un objeto con los datos necesarios
    return { mensajes, usuario, relation };
}



// -----------------------------------------------------------------------------------------------------------
//    MANEJO DE LA LÓGICA SI -- NO VIENE CON ARCHIVO NI OTRO MÉTODO DE FIRMA PERO SI VIENE CON FIRMA FÍSICA --
//  Es decir, no viene ningún método de firma pero SI viene la fecha de la firma física                     --
// -----------------------------------------------------------------------------------------------------------
async function handleRelationWithSignatureDateWithoutOtherSignatureMethods({ req, usuario, projectId, tenantId, firmadoAt, mensajes }) {
    let relation;
    try {
        relation = await InclusiveUserProject.findOneAndUpdate(
            { tenantId, inclusiveUserId: usuario._id, projectId },
            {
                $setOnInsert: {
                    tenantId,
                    inclusiveUserId: usuario._id,
                    projectId,
                    state: 'signed',
                    signature: {
                        method: 'manual', // o 'physical', según tu modelo
                        signedAt: new Date(firmadoAt), // Fecha de la firma física que nos llega desde el front
                        signedBy: req.usuario._id,
                        pdf: null, // ojo esto es un objeto, vamos a dejarlo en null, es necesario para que no de error de validación
                        external: null, // ojo esto es un objeto, vamos a dejarlo en null, es necesario para que no de error de validación
                        note: 'Fecha de firma proporcionada sin método de firma.'
                    },
                    createdBy: req.usuario._id,
                    updatedBy: req.usuario._id
                }
            },
            { upsert: true, new: true }
        );
        mensajes.push('Relación usuario-proyecto registrada como firmada físicamente (sin PDF).');
    } catch (err) {
        mensajes.push('Error al registrar la relación firmada físicamente en InclusiveUserProject.');
        throw err;
    }

    return { mensajes, usuario, relation };
}

// -----------------------------------------------------------------------------
//                 MANEJO DE LA LÓGICA SI -- VIENE CON ARCHIVO PDF            --
// -----------------------------------------------------------------------------
async function handleRelationWithPdf({ usuario, projectId, tenantId, req, mensajes }) {
    // Aquí iría la lógica para guardar el PDF, extraer metadatos, etc.
    // Por ahora solo creamos la relación en InclusiveUserProject

    let relation;
    try {
        relation = await InclusiveUserProject.findOneAndUpdate(
            { tenantId, inclusiveUserId: usuario._id, projectId },
            {
                $setOnInsert: {
                    tenantId,
                    inclusiveUserId: usuario._id,
                    projectId,
                    state: 'pending',
                    createdBy: req.usuario._id,
                    updatedBy: req.usuario._id,
                    // Otros campos relacionados con el PDF si los necesitas
                }
            },
            { upsert: true, new: true }
        );
        mensajes.push('Relación usuario-proyecto registrada en InclusiveUserProject (con PDF).');
    } catch (err) {
        mensajes.push('Error al registrar la relación en InclusiveUserProject (con PDF).');
        throw err;
    }

    return { mensajes, usuario, relation };
}









module.exports = router;