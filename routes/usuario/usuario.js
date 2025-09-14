const express = require('express');
// var mongoose = require('mongoose');
const mongoose = require('mongoose');

const app = express();
const { verificaToken } = require('../../middlewares/verificaToken')
const filtrarPorPrivilegios = require('../../middlewares/filtrarPorPrivilegios');
let Usuario = require('../../models/usuario/usuarios');
// Para la búsqueda de las asistencias de  usuario
const Asistencia = require('../../models/aisitencia/aistencia');
const config = require('../../config/config');
const path = require('path');
const fs = require('fs');
const usuarios = require('../../models/usuario/usuarios');

//======================================================
//                  LISTADO DE USUARIOS
//======================================================

app.get('/',verificaToken, filtrarPorPrivilegios, (req, res) => {


    // La query será filtrada por los privilegios que tenga el usuario
    let query = { ...req.privilegiosFiltro };
    (async () => {
        try {
            const usuario = await Usuario.find(query)
                .populate('proyecto')
                .populate('provincia')
                .populate('municipio')
                .populate('asistencia');
            res.json({
                success: true,
                message: "Usuario creado correctamente",
                data: { usuario }
            });
        } catch (err) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Error al cargar los Usuarios',
                err
            });
        }
    })();

});


//======================================================================================================================
//      DETALLE USUARIO RESPUESTA COMPUTADA PARA SER CONSUMIDA DIRECTAMENTE POR EL FRONT SIN CALCULOS EN EL FRONT
//======================================================================================================================
// Con este endpoint buscamos un usuario por su ID y además cargamos sus asistencias
// Este endpoint es para cargar un usuario concreto y sus asistencias

app.get('/:id', verificaToken,async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id)
      .populate('proyecto')
      .populate('provincia')
      .populate('municipio')
      .lean();
      
    if (!usuario) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Usuario no encontrado'
      });
    }
    
    // Llamamos a la función que busca las asistencias del usuario y las agrupa por proyectos
    // pero pueden haber proyectos sin asistencias, con lo que tendremos que comparar los proyectos del usuario con las asistencias que 
    // nos llegan agrupadas por proyecto gracias a la funcinon buscarAsistenciasUsuario
    const datosAsistencias = await buscarAsistenciasUsuario(req.params.id);
    const { activeProjects, inactiveProjects } = completarProyectosSinAsistencias(usuario, datosAsistencias);
    usuario.activeProjects = activeProjects;
    usuario.inactiveProjects = inactiveProjects;
    
    
    // Enriquecer usuario con datos adicionales
    usuario.edad = calcularEdad(usuario.fnacimiento);
    usuario.asistencias = datosAsistencias.asistencias;
    // usuario.activeProjects = datosAsistencias.activeProjects;     Esto solo calcula los proyectos que tienen asistencias
    // usuario.inactiveProjects = datosAsistencias.inactiveProjects; Esto solo calcula los proyectos que no tienen asistencias
  

    // Vamos a devolver los proyectos separados por estado independiente que tengan o no asistencias.
    // const { activeProjects, inactiveProjects } = separarProyectosPorEstado(usuario.proyecto);
    
    // Cálculos adicionales si hay asistencias
    if (datosAsistencias.asistencias.length > 0) {
      usuario.fechaUltimaAsistencia = datosAsistencias.asistencias[0].fAtencion;
      usuario.tiempoDesdeUltimaAsistencia = calcularTiempoDesdeUltimaAsistencia(datosAsistencias.asistencias);
    }


    res.json({
      ok: true,
      usuario
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      mensaje: 'Error al procesar la solicitud',
      error
    });
  }
});

//======================================================================================================================
//      ENDPOINT PARA ENVIAR LA FOTO DE UN USUARIO
//======================================================================================================================

app.get('/:id/foto',verificaToken, async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.params.id);
        if (!usuario || !usuario.profilePhoto) {
            return res.status(404).json({ ok: false, mensaje: 'Foto no encontrada' });
        }

        // Construye la ruta absoluta al archivo
        const fotoPath = path.join(config.STORAGE_BASE_PATH, usuario.profilePhoto);

        if (!fs.existsSync(fotoPath)) {
            return res.status(404).json({ ok: false, mensaje: 'Archivo no encontrado' });
        }

        // Opcional: solo permite acceso si el usuario está autenticado o es admin
        // if (!req.user || (req.user._id !== usuario._id && !req.user.isAdmin)) {
        //     return res.status(403).json({ ok: false, mensaje: 'No autorizado' });
        // }

        // Detecta el tipo MIME (puedes usar 'mime-types' si quieres más precisión)
        res.setHeader('Content-Type', 'image/jpeg');
        fs.createReadStream(fotoPath).pipe(res);
    } catch (err) {
        console.error('Error al servir la foto de perfil:', err);
        res.status(500).json({ ok: false, mensaje: 'Error interno al servir la foto' });
    }
});



// ---------------------------------------------------------------------------------------------------------------------
//        CALCULOS NECEARIOS LOS CUALES SE HACEN EN EL BACKEND PARA QUE NO TENGA QUE HACERLOS EL FRONT
// ---------------------------------------------------------------------------------------------------------------------

// Para agrupar las asistencias por proyecto
function agruparAsistenciasPorProyecto(asistencias) {
    console.log('Agrupando asistencias por proyecto');
    if (!asistencias || asistencias.length === 0) {
        return {
            activeProjects: [],
            inactiveProjects: []
        };
    }
    
    // Objetos para agrupar temporalmente
    const proyectosActivosMap = {};
    const proyectosInactivosMap = {};
    
    // Agrupar asistencias por proyecto
    asistencias.forEach(asistencia => {
        console.log('Procesando asistencia:', asistencia);
        if (!asistencia.proyecto) return; // Verificar si la asistencia tiene un proyecto asociado
        
        const proyectoId = asistencia.proyecto_id;
        const proyectoNombre = asistencia.proyecto.nombre || 'Proyecto sin nombre';
        
        // Determinar si el proyecto está activo
        const esProyectoActivo = asistencia.proyecto_id.activo !== false;
        
        // Seleccionar el mapa correcto según el estado del proyecto
        const mapaDestino = esProyectoActivo ? proyectosActivosMap : proyectosInactivosMap;
        
        // Si no existe este proyecto en el mapa, inicializarlo
        if (!mapaDestino[proyectoId]) {
            mapaDestino[proyectoId] = {
                proyecto: {
                    _id: proyectoId,
                    nombre: proyectoNombre,
                    activo: esProyectoActivo
                },
                asistencias: []
            };
        }
        
        // Añadir la asistencia al grupo correspondiente
        mapaDestino[proyectoId].asistencias.push(asistencia);
    });
    
    // Convertir los objetos mapa a arrays de resultados
    return {
        activeProjects: Object.values(proyectosActivosMap),
        inactiveProjects: Object.values(proyectosInactivosMap)
    };
}



/** Calcula la edad a partir de la fecha de nacimiento.
 * @param {string} fechaNacimiento - Fecha de nacimiento en formato ISO (YYYY-MM-DD).
 * @return {number|null} - Edad calculada o null si la fecha de nacimiento no es válida.
 */
function calcularEdad(fechaNacimiento) {
    console.log('Calculando edad para la fecha:', fechaNacimiento);
    if (!fechaNacimiento) return null;

    const fechaNac = new Date(fechaNacimiento);
    const hoy = new Date();
    let edad = hoy.getFullYear() - fechaNac.getFullYear();
    const m = hoy.getMonth() - fechaNac.getMonth();

    // Si aún no ha cumplido años este año, restar 1
    if (m < 0 || (m === 0 && hoy.getDate() < fechaNac.getDate())) {
        edad--;
    }

    return edad;
}

/** Busca asistencias de un usuario agrupadas por proyectos activos e inactivos
 *  Implementación optimizada usando el framework de agregación de Mongoose
 * @description Esta función busca todas las asistencias de un usuario y las agrupa por proyectos activos e inactivos.
 * 
 */
function buscarAsistenciasUsuario(usuarioId) {
  return new Promise(async (resolve, reject) => {
    try {
      // Convertir ID a ObjectId si es string
      const userId = typeof usuarioId === 'string'
        ? new mongoose.Types.ObjectId(usuarioId)
        : usuarioId;
      
      // 1. Obtener todas las asistencias ordenadas
      const todasAsistencias = await Asistencia.find({ usuario: userId })
        .populate('id_proyecto')
        .sort({ fAtencion: -1 })
        .lean();
      
      // 2. Usar agregación para agrupar por proyecto de forma eficiente
      const proyectosAgrupados = await Asistencia.aggregate([
        // Filtrar por usuario
        { $match: { usuario: userId } },
        
        // Obtener datos del proyecto
        { $lookup: { 
            from: 'proyectos', // Colección de proyectos (nombre en plural minúscula)
            localField: 'id_proyecto',
            foreignField: '_id',
            as: 'proyectoData'
        }},
        
        // Desenrollar array de proyecto (1 elemento)
        { $unwind: { 
            path: '$proyectoData',
            preserveNullAndEmptyArrays: true 
        }},
        
        // Agrupar por proyecto
        { $group: {
            _id: '$id_proyecto',
            proyecto: { $first: '$proyectoData' },
            asistencias: { $push: '$$ROOT' }
        }},
        
        // Añadir campo que determine si el proyecto es activo
        { $addFields: {
            esActivo: { 
                $cond: [
                    { $or: [
                        { $eq: ['$proyecto.estado', 'ACTIVO'] },
                        { $eq: ['$proyecto.activo', true] }
                    ]},
                    true,
                    false
                ]
            }
        }},
        
        // Agrupar por estado activo/inactivo
        { $group: {
            _id: '$esActivo',
            proyectos: { $push: {
                proyecto: '$proyecto',
                asistencias: '$asistencias'
            }}
        }},
        
        // Convertir resultado a estructura más amigable
        { $project: {
            esActivo: '$_id',
            proyectos: 1,
            _id: 0
        }}
      ]);
      
      // 3. Organizar el resultado final
      const resultado = {
        asistencias: todasAsistencias,
        activeProjects: [],
        inactiveProjects: []
      };
      
      // Procesar el resultado de la agregación
      proyectosAgrupados.forEach(grupo => {
        if (grupo.esActivo) {
          resultado.activeProjects = grupo.proyectos;
        } else {
          resultado.inactiveProjects = grupo.proyectos;
        }
      });
      
      resolve(resultado);
    } catch (err) {
      console.error('Error al buscar asistencias:', err);
      reject(err);
    }
  });
}

/** Esta función completa los proyectos del usuario con las asistencias encontradas
 * ya que nos podemos encontrar con que el usuario puede tener asignado un proyecto pero no tiene asistencia
 */
function completarProyectosSinAsistencias(usuario, datosAsistencias) {
   // Combina todos los proyectos con asistencias en un mapa
    const asistenciasPorProyecto = {};
    [...datosAsistencias.activeProjects, ...datosAsistencias.inactiveProjects].forEach(grupo => {
        if (grupo.proyecto && grupo.proyecto._id) {
            asistenciasPorProyecto[grupo.proyecto._id.toString()] = grupo.asistencias || [];
        }
    });

    // Separa proyectos activos/inactivos y añade asistencias
    const activeProjects = [];
    const inactiveProjects = [];
    usuario.proyecto.forEach(proj => {
        const asistencias = asistenciasPorProyecto[proj._id.toString()] || [];
        const proyectoObj = { ...proj, asistencias };
        if (proj.activo === true) {
            activeProjects.push(proyectoObj);
        } else {
            inactiveProjects.push(proyectoObj);
        }
    });

    return { activeProjects, inactiveProjects };
}

// Función para calcular días transcurridos desde la última asistencia
// Función para calcular tiempo transcurrido desde la última asistencia en formato legible
function calcularTiempoDesdeUltimaAsistencia(asistencias) {
    if (!asistencias || asistencias.length === 0) {
        return "Sin asistencias registradas";
    }

    // La última asistencia es la más reciente debido al ordenamiento
    const ultimaAsistencia = asistencias[0];
    const fechaUltimaAsistencia = new Date(ultimaAsistencia.fAtencion);
    const hoy = new Date();

    // Cálculo de la diferencia en días
    const diferenciaTiempo = hoy.getTime() - fechaUltimaAsistencia.getTime();
    const diasTotales = Math.floor(diferenciaTiempo / (1000 * 60 * 60 * 24));

    // Si es hoy o ayer, devolver mensaje específico
    if (diasTotales === 0) return "Hoy";
    if (diasTotales === 1) return "Ayer";

    // Calcular años, meses y días
    const años = Math.floor(diasTotales / 365.25);
    const meses = Math.floor((diasTotales % 365.25) / 30.44);
    const dias = Math.floor(diasTotales - (años * 365.25) - (meses * 30.44));

    // Construir el string de resultado
    let resultado = [];

    if (años > 0) {
        resultado.push(`${años} ${años === 1 ? 'año' : 'años'}`);
    }

    if (meses > 0) {
        resultado.push(`${meses} ${meses === 1 ? 'mes' : 'meses'}`);
    }

    if (dias > 0 || resultado.length === 0) {
        resultado.push(`${dias} ${dias === 1 ? 'día' : 'días'}`);
    }

    return resultado.join(', ');
}

// Función para separar proyectos por estado (activo/inactivo)
function separarProyectosPorEstado(proyectos) {
    const activeProjects = [];
    const inactiveProjects = [];
    if (Array.isArray(proyectos)) {
        proyectos.forEach(p => {
            if (p && p.activo === true) {
                activeProjects.push(p);
            } else {
                inactiveProjects.push(p);
            }
        });
    }
    return { activeProjects, inactiveProjects };
}



// Función para calcular días transcurridos desde la última asistencia
function calcularDiasDesdeUltimaAsistencia(asistencias) {
    if (!asistencias || asistencias.length === 0) {
        return null; // No hay asistencias registradas
    }

    // La primera asistencia es la más reciente debido al ordenamiento
    const ultimaAsistencia = asistencias[0];
    const fechaUltimaAsistencia = new Date(ultimaAsistencia.fAtencion);
    const hoy = new Date();

    // Cálculo de la diferencia en días
    const diferenciaTiempo = hoy.getTime() - fechaUltimaAsistencia.getTime();
    const diasTranscurridos = Math.floor(diferenciaTiempo / (1000 * 60 * 60 * 24));

    return diasTranscurridos;
}

// Función para enriquecer el objeto usuario con datos adicionales
function enriquecerUsuario(usuario, asistencias) {
    const usuarioObj = usuario.toObject();
    
    // Calcular edad
    usuarioObj.edad = calcularEdad(usuarioObj.fechaNacimiento);
    
    // Información de última asistencia
    usuarioObj.diasDesdeUltimaAsistencia = calcularDiasDesdeUltimaAsistencia(asistencias);
    usuarioObj.tiempoDesdeUltimaAsistencia = calcularTiempoDesdeUltimaAsistencia(asistencias);
    
    // Fecha exacta de la última asistencia
    if (asistencias && asistencias.length > 0) {
        usuarioObj.fechaUltimaAsistencia = asistencias[0].fAtencion;
    } else {
        usuarioObj.fechaUltimaAsistencia = null;
    }
    
    // Agrupar asistencias por proyectos activos e inactivos
    const { activeProjects, inactiveProjects } = agruparAsistenciasPorProyecto(asistencias);
    
    // Asignar directamente los arrays al objeto de usuario
    usuarioObj.activeProjects = activeProjects;
    usuarioObj.inactiveProjects = inactiveProjects;
    
    // Incluir todas las asistencias
    usuarioObj.asistencias = asistencias;
    
    return usuarioObj;
}


//======================================================
//                  BORRAR USUARIOS
//======================================================

// app.delete('/', (req, res) => {
//     console.log('HA ENTRADO BORRAR');
//     Usuario.deleteMany({},(err, pbDb) => {
//         if (err) {
//             return res.status(500).json({
//                 ok: false,
//                 mensaje: 'Ha surgido un error al tratar de crear una nueva actuacion Marco',
//                 err
//             });
//         };
//     });
// });




//============================================================================
//       **     REGISTRO ACTUALIZACION USUARIO
//============================================================================

app.put('/', async (req, res) => {
  const body = req.body;

  if (!body._id) {
    return res.status(400).json({ ok: false, mensaje: 'Falta el campo _id para actualizar el usuario' });
  }
  if (!mongoose.Types.ObjectId.isValid(body._id)) {
    return res.status(400).json({ ok: false, mensaje: 'El _id proporcionado no es válido' });
  }

  // --- utils de normalización ---
  const normalizarTexto = (texto) =>
    (texto ?? '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/\s+/g, ' ')
      .trim();

  try {
    // 1) Lee el doc actual para poder combinar (por si en body no vienen todos los campos)
    const actual = await Usuario.findById(body._id).lean();
    if (!actual) {
      return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado' });
    }

    // 2) Combina doc actual con lo que llega en body
    const combinado = { ...actual, ...body };

    // 3) Calcula full y tokens
    const nombre = normalizarTexto(combinado.nombre);
    const apellidos = normalizarTexto(
      combinado.apellidos ??
      [combinado.apellido1, combinado.apellido2].filter(Boolean).join(' ')
    );
    const full = normalizarTexto(
      combinado.nombreCompletoNormalizado || [nombre, apellidos].filter(Boolean).join(' ')
    );
    const tokens = full ? full.split(' ').filter(Boolean) : [];

    // 4) Construye el $set final (evita que manden _id dentro de $set)
    const { _id, ...resto } = body;
    const update = {
      ...resto,
      nombreCompletoNormalizado: full,
      nombreTokens: tokens,
    };

    // 5) Actualiza con validadores y devuelve el doc nuevo
    const usuarioActualizado = await Usuario.findByIdAndUpdate(
      body._id,
      { $set: update },
      { new: true, runValidators: true, context: 'query' }
    );

    // 6) Populate
    const usuarioPopulado = await Usuario.findById(usuarioActualizado._id)
      .populate('provincia')
      .populate('municipio');

    return res.status(200).json({ ok: true, usuario: usuarioPopulado });
  } catch (err) {
    return res.status(500).json({ ok: false, mensaje: 'Error al actualizar usuario', err });
  }
});

module.exports = app;





