import jwt from 'jsonwebtoken';
import config from '../config/config.js';
const { SEED } = config;

async function verificaToken(req, res, next) {
    try {
        let token = req.get('Authorization');
        if (!token) {
            return res.status(401).json({
                ok: false,
                mensaje: 'No se proporcionó el token',
            });
        }
        // Permitir formato 'Bearer ...'
        if (token.startsWith('Bearer ')) {
            token = token.slice(7, token.length);
        }
        const decoded = jwt.verify(token, SEED);
        req.usuario = decoded.usuario;
        next();
    } catch (err) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Token incorrecto o expirado',
            errors: err
        });
    }
}

export { verificaToken };