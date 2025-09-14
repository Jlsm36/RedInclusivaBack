
const jwt = require('jsonwebtoken');
const { SEED} = require('../config/config');

function verificaToken(req, res, next) {
    let token = req.get('Authorization');
    verify(token, SEED, (err, decoded) => {
        if (err) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Token incorrecto',
                errors: err
            });
        }
        req.usuario = decoded.usuario; // Informa que el usuario tiene un token correcto
        next();
    });
};

module.exports = {
    verificaToken
};