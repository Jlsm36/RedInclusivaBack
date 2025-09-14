// const jwt = require('jsonwebtoken');
// const { SEED, JWT_ISSUER, JWT_AUDIENCE } = require('../config/config');

//======================================================
//                VERIFICAR TOKEN
//======================================================

/**
 * Autenticación: verifica el JWT y adjunta req.user con roles y permisos normalizados.
 * Requiere que el payload tenga { usuario: { ... } } o { user: { ... } }.
 */

// function authenticate(req, res, next) {
//    
//   try {
//     const token = extractToken(req);
//     if (!token) return res.status(401).json({ ok:false, message:'Falta Authorization Bearer' });

//     const decoded = jwt.verify(token, SEED, {
//       algorithms: ['HS256'],
//       issuer: JWT_ISSUER || undefined,
//       audience: JWT_AUDIENCE || undefined,
//       clockTolerance: 5
//     });

//     const rawUser = decoded?.usuario || decoded?.user;
//     if (!rawUser) return res.status(401).json({ ok:false, message:'Payload inválido: falta usuario' });

//     const roles = Array.isArray(rawUser.roles) ? rawUser.roles : (rawUser.rol ? [rawUser.rol] : []);
//     const permissions = Array.isArray(rawUser.permisos) ? rawUser.permisos :
//                         (Array.isArray(rawUser.permissions) ? rawUser.permissions : []);

//     req.user = { id: rawUser.id || rawUser._id || rawUser.uid, ...rawUser, roles, permissions };
//     res.locals.user = req.user;
//     next();
//   } catch (err) {
//     return res.status(401).json({ ok:false, message:'Token incorrecto o expirado' });
//   }
// }




// FUNCIONES NECESARIAS PARA SABER SI UN USUARIO TIENE PERMISOS

/**
 * Extrae el token "Bearer xxx" o el valor crudo si viene sin prefijo.
 */
// function extractToken(req) {
//   const h = req.get('Authorization') || req.get('authorization') || '';
//   if (!h) return null;
//   const m = h.match(/^Bearer\s+(.+)$/i);
//   return m ? m[1] : h.trim();
// }



/**
 * Autoriza por roles/permisos.
 * - rolesAny: al menos uno de esos roles
 * - rolesAll: todos esos roles
 * - permsAny: al menos uno de esos permisos
 * - permsAll: todos esos permisos
 */
// export function authorize({ rolesAny, rolesAll, permsAny, permsAll } = {}) {
//   return (req, res, next) => {
//     const u = req.user;
//     if (!u) return res.status(401).json({ ok:false, message:'No autenticado' });

//     const userRoles = new Set(u.roles || []);
//     const userPerms = new Set(u.permissions || []);

//     const hasAll = (items = [], set) => items.every(i => set.has(i));
//     const hasAny = (items = [], set) => items.some(i => set.has(i));

//     if (rolesAll && !hasAll(rolesAll, userRoles))
//       return res.status(403).json({ ok:false, message:'Faltan roles requeridos', missing: rolesAll.filter(r => !userRoles.has(r)) });

//     if (rolesAny && !hasAny(rolesAny, userRoles))
//       return res.status(403).json({ ok:false, message:'No cumple roles permitidos' });

//     if (permsAll && !hasAll(permsAll, userPerms))
//       return res.status(403).json({ ok:false, message:'Faltan permisos requeridos', missing: permsAll.filter(p => !userPerms.has(p)) });

//     if (permsAny && !hasAny(permsAny, userPerms))
//       return res.status(403).json({ ok:false, message:'No cumple permisos permitidos' });

//     return next();
//   };
// }

/**
 * Atajo comunes
 */
// export const requireRoles = (...roles) => authorize({ rolesAny: roles });
// export const requirePermissions = (...perms) => authorize({ permsAny: perms });


// module.exports = {
//     authenticate
// };

