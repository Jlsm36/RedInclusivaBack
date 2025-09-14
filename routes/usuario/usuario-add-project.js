const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Usuario = require('../../models/usuario/usuarios');
const Proyecto = require('../../models/proyecto/proyecto');
const { verificaToken } = require('../../middlewares/verificaToken');

router.post('/', verificaToken, async (req, res) => {
    try {
        const { userId, projectId, hasAuthorization } = req.body;

        // Validación básica
        if (!userId || !projectId) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Faltan userId o projectId'
            });
        }

        // Busca el usuario
        const usuario = await Usuario.findById(userId);
        if (!usuario) {
            return res.status(404).json({
                success: false,
                mensaje: 'Usuario no encontrado',
                data: [],
                errors: err
            });
        }

        // Para buscar si el proyecto se encuentra asignado al usuario
        if (usuario.proyecto.includes(projectId)) {
            return res.status(409).json({
                success: false,
                message: 'El proyecto ya está asignado a este usuario',
                data: [],
                errors: err
            });
        } else {
            usuario.proyecto.push(projectId);
        }

        // Si quieres guardar la autorización, puedes añadir un campo extra
        // usuario.autorizaciones = usuario.autorizaciones || [];
        // usuario.autorizaciones.push({ projectId, hasAuthorization });

        await usuario.save();

        res.status(200).json({
            success: true,
            message: 'Proyecto añadido al usuario correctamente',
            usuario
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Error al añadir proyecto al usuario',
            errors: err
        });
    }
});

module.exports = router;