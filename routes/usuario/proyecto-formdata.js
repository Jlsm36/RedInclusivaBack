const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../../config/config');
const Usuario = require('../../models/usuario/usuarios');
const Proyecto = require('../../models/proyecto/proyecto'); // Ajusta el path si es necesario
const { verificaToken } = require('../../middlewares/verificaToken');
// todo: aplicar para mas adelante
// const  filtrarPorPrivilegios  = require('../../middlewares/filtrarPorPrivilegios');

// Carpeta base para PDFs de proyectos
const baseFolder = config.STORAGE_BASE_PATH;

// Configuración de Multer para PDFs
const tempDir = path.join(baseFolder, 'temp');
if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}
const tempStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, tempDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: tempStorage });

// ============================================================================
//      POST para crear proyecto con posible PDF de autorización
// ============================================================================
// todo: para aplicar mas adelante: filtrarPorPrivilegios,
router.post('/', verificaToken, upload.single('signedDocument'), async (req, res) => {
    console.log('??????????????? Inicio de procesamiento de proyecto con posible PDF');
    //    ****   LO QUE NOS PUEDE VENIR DEL FRONT   ***
    //   projectId: string;
    //   inclusiveUserId: string;
    //   signatureDate?: string; // Fecha manual introducida por el usuario (opcional)
    //   signatureDateFromPdf?: Date; // Fecha detectada en el PDF (opcional)
    //   signatureByUser?: Date; // Usuario que firma (opcional)
    //   signedDocument?: File; // Archivo PDF firmado (opcional)
    const mensajes = [];

    try {
        const { projectId, inclusiveUserId } = req.body;

        // Validaciones básicas
        if (!projectId || !inclusiveUserId) {
            mensajes.push('Faltan projectId o inclusiveUserId');
            return res.status(400).json({ success: false, message: mensajes });
        }

        // Sanitización de ObjectId
        if (!mongoose.Types.ObjectId.isValid(projectId) || !mongoose.Types.ObjectId.isValid(inclusiveUserId)) {
            mensajes.push('projectId o inclusiveUserId no son ObjectId válidos');
            return res.status(400).json({ success: false, message: mensajes });
        }

        const usuario = await Usuario.findById(inclusiveUserId);
        if (!usuario) {
            mensajes.push('Usuario no encontrado');
            return res.status(404).json({ success: false, message: mensajes });
        }

        const proyecto = await Proyecto.findById(projectId);
        if (!proyecto) {
            mensajes.push('Proyecto no encontrado');
            return res.status(404).json({ success: false, message: mensajes });
        }

        // Modularización de la lógica principal
        if (req.file) {
            resultado = await handleProjectWithFile({ usuario, proyecto, req, res, mensajes });
        } else {
            resultado =await handleProjectWithoutFile({ usuario, projectId, req, res, mensajes });
        }

        await usuario.save();

        // Envía la respuesta de éxito aquí
        return res.status(200).json({
            success: true,
            message: resultado.mensajes,
            usuario: resultado.usuario
        });

    } catch (err) {
        // console.error("El error es :", err);
        mensajes.push('Error al procesar la firma del proyecto');
        res.status(500).json({ success: false, message: mensajes, errors: err });
    }
});


// --------------------------------------------------------------------------------
//                 MANEJO DE LA LOGICA SI  -- VIENE CON ARCHIVO --
// --------------------------------------------------------------------------------

async function handleProjectWithFile({ usuario, proyecto, req, mensajes }) {
    const { projectId, inclusiveUserId } = req.body;

    // Carpeta y nombre del PDF
    const baseFolder = config.STORAGE_BASE_PATH;
    const userFolder = path.join(baseFolder, `user_${inclusiveUserId}`);
    const authorizedFolder = path.join(userFolder, 'authorizedProjects');

    if (!fs.existsSync(userFolder)) {
        fs.mkdirSync(userFolder, { recursive: true });
    }
    if (!fs.existsSync(authorizedFolder)) {
        fs.mkdirSync(authorizedFolder, { recursive: true });
    }

    const destino = path.join(authorizedFolder, `${inclusiveUserId}-${projectId}-autorizacion.pdf`);
    if (fs.existsSync(destino)) {
        await fs.promises.unlink(destino);
        mensajes.push('Se ha encontrado un archivo PDF anterior y se ha sobrescrito');
    }
    await fs.promises.rename(req.file.path, destino);
    const pdfPath = `user_${inclusiveUserId}/authorizedProjects/${inclusiveUserId}-${projectId}-autorizacion.pdf`;
    mensajes.push('Archivo PDF guardado correctamente');

    // Inicializa projects si no existe
    if (!Array.isArray(usuario.projects)) {
        usuario.projects = [];
    }
    // TODO: HAY QUE REVISAR DETENIDAMENTE ESTA LÓGICA.
    // Busca si el usuario ya tiene el proyecto en projects para actualizar añadiendo un nuevo estado en el historial
    let projectRef = usuario.projects.find(p => p.proyectoId.equals(projectId));
    if (projectRef) {// Si existe actualizamos los datos de la firma
        projectRef.firmadoPor = req.usuario._id;
        projectRef.firmadoAt = new Date();
        projectRef.pdfPath = pdfPath;
        projectRef.estado = 'firmado';
        projectRef.modificaciones.push({
            type: 'firmar',
            field: 'estado',
            from: projectRef.estado,
            to: 'firmado',
            by: req.usuario._id,
            at: new Date(),
            note: 'Firma realizada con PDF y subido'
        });
        mensajes.push('Proyecto actualizado como firmado con PDF');
    } else {
        // Si no existe, lo añade
        usuario.projects.push({
            proyectoId: projectId,
            firmadoPor: req.usuario._id,
            firmadoAt: new Date(),
            pdfPath,
            estado: 'firmado',
            modificaciones: [{
                type: 'firmar',
                field: 'estado',
                from: 'pendiente',
                to: 'firmado',
                by: req.usuario._id,
                at: new Date(),
                note: 'Firma digital realizada con PDF'
            }]
        });
        mensajes.push('Proyecto añadido y marcado como firmado con PDF');
    }

    return { mensajes, usuario }; // devolvemos ambos, tanto el mensaje como el usuario actualizado
}


// -------------------------------------------------------------------------------
//                      MANEJO DE LA LOGICA SI NO VIENE CON ARCHIVO
// -------------------------------------------------------------------------------

async function handleProjectWithoutFile({ usuario, projectId, req, mensajes }) {
    // console.log('Manejo sin archivo PDF', 'proyecto:', projectId, 'usuario:', usuario._id);
    const { firmadoAt } = req.body;

    // console.log('Referencia del proyecto en usuario:', firmadoAt);
    // Inicializa projects si no existe
    if (!Array.isArray(usuario.projects)) {
        usuario.projects = [];
    }

    // Busca si el usuario ya tiene el proyecto en projects
    let projectRef = usuario.projects.find(p => p.proyectoId.equals(projectId));

    if (firmadoAt) {
        // Caso: se marca como firmado pero sin PDF (firma física)
        // console.log('Fecha de firma proporcionada:', firmadoAt);
        const fechaFirma = new Date(firmadoAt);
        if (isNaN(fechaFirma.getTime())) {
            mensajes.push('La fecha de firma no es válida');
            return;
        }
        if (projectRef) {
            projectRef.firmadoPor = req.usuario._id;
            projectRef.firmadoAt = fechaFirma;
            projectRef.pdfPath = null;
            projectRef.estado = 'firmado';
            projectRef.modificaciones.push({
                type: 'firmar',
                field: 'estado',
                from: projectRef.estado,
                to: 'firmado',
                by: req.usuario._id,
                at: new Date(),
                note: 'Firma física registrada sin PDF'
            });
            mensajes.push('Proyecto actualizado como firmado sin PDF');
        } else {
            usuario.projects.push({
                proyectoId: projectId,
                firmadoPor: req.usuario._id,
                firmadoAt: fechaFirma,
                pdfPath: null,
                estado: 'firmado',
                modificaciones: [{
                    type: 'firmar',
                    field: 'estado',
                    from: 'pendiente',
                    to: 'firmado',
                    by: req.usuario._id,
                    at: new Date(),
                    note: 'Firma física registrada sin PDF'
                }]
            });
            mensajes.push('Proyecto añadido y marcado como firmado sin PDF');
        }
    } else {
        // Caso: solo se asigna el proyecto, queda pendiente de firma
        if (projectRef) {
            mensajes.push('El proyecto ya estaba asignado y pendiente de firma');
        } else {
            usuario.projects.push({
                proyectoId: projectId,
                estado: 'pendiente',
                modificaciones: [{
                    type: 'asignar',
                    field: 'estado',
                    from: null,
                    to: 'pendiente',
                    by: req.usuario._id,
                    at: new Date(),
                    note: 'Proyecto asignado, pendiente de firma'
                }]
            });
            mensajes.push('Proyecto asignado y pendiente de firma');
        }
    }
    // console.log('Usuario después de modificaciones:', usuario);

    return { mensajes, usuario }; // devolvemos ambos, tanto el mensaje como el usuario actualizado
}
module.exports = router;