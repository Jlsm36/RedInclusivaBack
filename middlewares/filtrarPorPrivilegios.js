// import User from '../models/user/user.js';
const User = require('../models/user/user');


async function filtrarPorPrivilegios(req, res, next) {
    // Asegúrate de que req.usuario está definido (verificaToken debe ir antes)
    if (!req.usuario || !req.usuario._id) {
        return res.status(401).json({
            success: false,
            message: 'Usuario no autenticado'
        });
    }

    // Construye el filtro de privilegios
    // Recupera el usuario actualizado solo con los campos necesarios
    try {
        const usuario = await User.findById(req.usuario._id)
            .select('provinciasAutorizadas proyectosAutorizados')
            .lean();

        req.privilegiosFiltro = {};
        if (Array.isArray(usuario.provinciasAutorizadas) && usuario.provinciasAutorizadas.length > 0) {
            req.privilegiosFiltro.provincia = { $in: usuario.provinciasAutorizadas };
        }
        // if (Array.isArray(usuario.proyectosAutorizados) && usuario.proyectosAutorizados.length > 0) {
        //     req.privilegiosFiltro.proyecto = { $in: usuario.proyectosAutorizados };
        // }
        
        next();
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Error al comprobar privilegios del usuario',
            errors: err
        });
    }

}

module.exports = filtrarPorPrivilegios;