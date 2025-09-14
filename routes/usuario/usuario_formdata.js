const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../../config/config');
const Usuario = require('../../models/usuario/usuarios');
const sharp = require('sharp');

// Asegura que la carpeta temporal existe al iniciar la app
const tempDir = path.join(config.STORAGE_BASE_PATH, 'temp');
if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

// Configuración de Multer para guardar en carpeta temporal
const tempStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, tempDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: tempStorage });





// ==================================================================================
//          Rutas para manejar el formulario de usuario con FormData
//          POST para crear usuario con archivo
// ==================================================================================
router.post('/', upload.single('archivo'), async (req, res) => {
    try {
        const body = req.body;

        // Validación básica de campos obligatorios
        const camposObligatorios = [
            'nombre', 'apellidos', 'dni', 'genero', 'provincia', 'municipio',
            'gradoDiscapacidad', 'tipoDiscapacidad', 'fnacimiento', 'telefono',
            'direccion', 'cp', 'email'
        ];
        for (const campo of camposObligatorios) {
            if (!body[campo]) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Falta el campo obligatorio: ${campo}`
                });
            }
        }

        // --- Control de coincidencia de nombre completo normalizado enviaremos un aviso al front que existe un nombre y apellidos coincidentes ---
        const forzarGuardado = body.forzarGuardado === true || body.forzarGuardado === 'true';

        // function normalizarTexto(texto) {
        //     return texto
        //         ? texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim()
        //         : '';
        // }
        function normalizarTexto(texto) {
            return texto
                ? texto.normalize('NFD')
                    // protege la ñ (minúscula y mayúscula) antes de quitar diacríticos
                    .replace(/n\u0303/g, 'ñ')
                    .replace(/N\u0303/g, 'Ñ')
                    .replace(/[\u0300-\u036f]/g, '') // elimina el resto de diacríticos
                    .toUpperCase()
                    .replace(/\s+/g, ' ')
                    .trim() : '';
        }


        const nombreCompletoNormalizado = normalizarTexto(`${body.nombre} ${body.apellidos}`);

        const usuarioCoincidente = await Usuario.findOne({ nombreCompletoNormalizado });

        // Si hay conflicto de nombre completo y no se fuerza el guardado
        if (usuarioCoincidente && !forzarGuardado) {
            return res.status(409).json({
                ok: false,
                mensaje: 'Ya existe un usuario con el mismo nombre y apellidos. ¿Desea continuar?',
                conflictoNombre: true
            });
        }


        console.log('Creando usuario con FormData:', body);

        // Conversión de campos booleanos
        const parseBool = v => v === 'true' || v === true;

        // Crear usuario (fRegistro: fecha actual)
        const usuario = new Usuario({
            nombre: body.nombre,
            apellidos: body.apellidos,
            dni: body.dni,
            genero: body.genero,
            provincia: body.provincia,
            municipio: body.municipio,
            gradoDiscapacidad: body.gradoDiscapacidad,
            tipoDiscapacidad: body.tipoDiscapacidad,
            fnacimiento: body.fnacimiento,
            telefono: body.telefono,
            direccion: body.direccion,
            cp: body.cp,
            email: body.email,
            proyecto: body.proyecto,
            fRegistro: new Date(),
            cuidador: parseBool(body.cuidador),
            desfavorecida: parseBool(body.desfavorecida),
            activo: parseBool(body.activo)
        });

        // Si hay archivo, moverlo a la carpeta definitiva del usuario
        if (req.file) {
            const userId = usuario._id.toString();
            const userFolder = path.join(config.STORAGE_BASE_PATH, `user_${userId}`);
            if (!fs.existsSync(userFolder)) {
                fs.mkdirSync(userFolder, { recursive: true });
            }
            const tipoArchivo = body.tipoArchivo || 'profile-photo';
            // const ext = path.extname(req.file.originalname);
            // const destino = path.join(userFolder, `${userId}-${tipoArchivo}${ext}`);
            const destino = path.join(userFolder, `${userId}-profile-photo.jpg`);
            // Llama a la función de optimización
            await procesarImagenPerfil(req.file.path, destino);
            // await fs.promises.rename(req.file.path, destino);
            usuario.profilePhoto = `user_${userId}/${userId}-profile-photo.jpg`;
        }

        await usuario.save();

        res.status(200).json({
            success: true,
            message: "Usuario creado correctamente",
            data: usuario
        });

        // VAMOS A CAPTURAR EL ERROR Y ENVIARLO AL FRONT PARA QUE LO RECONOZCA Y PUEDA MOSTRARLO EN PANTALLA AL USUARIO
    } catch (err) {
        // Si hay archivo temporal, intenta borrarlo
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            try {
                await fs.promises.unlink(req.file.path);
            } catch (e) {
                console.error('No se pudo borrar el archivo temporal:', e);
            }
        }
        console.error('Error en usuario_formdata: err', err.errors.dni);
        console.error('Error en usuario_formdata: err.name', err.name);
        console.error('Error en usuario_formdata: err.message', err.message);
        console.error('Error en usuario_formdata: err.stack', err.stack);
        console.error('Error en usuario_formdata: err.path', err.path);


        if (err.name === 'ValidationError') {
            console.log('Entramos en el ValidationError', err.name);
            // Detecta si el error es por dni único
            if (err.errors && err.errors.dni && err.errors.dni.kind === 'unique') {
                console.log('Error de validación por dni único');
                return res.status(400).json({
                    success: false,
                    message: 'El DNI ya está registrado.',
                    conflictoDni: true,
                    errores: {
                        dni: {
                            message: err.errors.dni.message
                        }
                    }
                });
            }
            // Otros errores de validación
            return res.status(400).json({
                ok: false,
                message: 'Datos inválidos para usuario',
                errores: err.errors
            });
        }
        // // Si hay conflicto de DNI (por ejemplo, en el catch de save)
        // if (err.code === 11000 && err.keyPattern && err.keyPattern.dni) {
        //     return res.status(409).json({
        //         ok: false,
        //         mensaje: 'El DNI ya está registrado.',
        //         conflictoDni: true
        //     });
        // }
        // res.status(500).json({
        //     ok: false,
        //     mensaje: 'Error al crear el usuario',
        //     err
        // });
    }
});



// ====================================================================
//          PUT para actualizar solo la foto del usuario
// ====================================================================
router.put('/foto', upload.single('archivo'), async (req, res) => {
    console.log('PUT /usuario/foto - Actualizando foto de usuario');
    try {
        // Permite recibir _id tanto en req.body._id como en req.body.userId
        const _id = req.body._id || req.body.userId;
        if (!_id) {
            return res.status(400).json({ ok: false, mensaje: 'Falta el _id del usuario' });
        }

        const usuario = await Usuario.findById(_id);
        if (!usuario) {
            // Borra el archivo subido si el usuario no existe
            if (req.file && req.file.path && fs.existsSync(req.file.path)) {
                await fs.promises.unlink(req.file.path);
            }
            return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado' });
        }

        // Borra la foto anterior si existe
        if (usuario.profilePhoto) {
            const fotoAnterior = path.join(config.STORAGE_BASE_PATH, usuario.profilePhoto);
            if (fs.existsSync(fotoAnterior)) {
                try { await fs.promises.unlink(fotoAnterior); } catch (e) { }
            }
        }

        // Mueve la nueva foto a la carpeta del usuario
        if (req.file) {
            const userId = usuario._id.toString();
            const userFolder = path.join(config.STORAGE_BASE_PATH, `user_${userId}`);
            // Crea la carpeta si no existe
            if (!fs.existsSync(userFolder)) {
                fs.mkdirSync(userFolder, { recursive: true });
            }
            // const ext = path.extname(req.file.originalname);
            const destino = path.join(userFolder, `${userId}-profile-photo.jpg`);

            // Llama a la función de optimización
            await procesarImagenPerfil(req.file.path, destino);


            // await fs.promises.rename(req.file.path, destino);
            usuario.profilePhoto = `user_${userId}/${userId}-profile-photo.jpg`;
            await usuario.save();
        } else {
            return res.status(400).json({ ok: false, mensaje: 'No se ha enviado archivo' });
        }

        // Devuelve el usuario actualizado with populate
        const usuarioPopulado = await Usuario.findById(usuario._id)
            .populate('provincia')
            .populate('municipio');

        res.status(200).json({ ok: true, usuario: usuarioPopulado });
    } catch (err) {
        // Borra el archivo temporal si hay error
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            try { await fs.promises.unlink(req.file.path); } catch (e) { }
        }
        console.error('Error al actualizar la foto del usuario:', err);
        res.status(500).json({ ok: false, mensaje: 'Error al actualizar la foto', err });
    }
});






// ====================================================================
//                   FUNCIÓN PARA PROCESAR IMAGEN
// ====================================================================


// Para evitar la inyección de código malicioso, se asegura que la imagen sea un archivo válido
// fuerza el formato a JPG y redimensiona a 128x128 píxeles
async function procesarImagenPerfil(inputPath, outputPath, width = 250, height = 250, quality = 90) {
    // Siempre convierte y redimensiona a JPG
    await sharp(inputPath)
        .resize(width, height, {
            fit: 'cover',
            position: 'center',
            // withoutEnlargement: true
        })
        .jpeg({ quality })
        .toFile(outputPath);

    // Borra el archivo temporal original
    try { await fs.promises.unlink(inputPath); } catch (e) {
        console.error('No se pudo borrar el archivo temporal:', e);
    }
}

module.exports = router;