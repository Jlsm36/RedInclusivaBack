const express = require('express');
const app = express();
let Usuario = require('../../models/usuario/usuarios');
const Provincia = require('../../models/localizacion/provincia');

//========================================================================================================
//      ESTADÍSTICAS DE USUARIOS POR PROVINCIA Y GÉNERO
//========================================================================================================

app.put('/', (req, res) => {
  const proyectoId = req.body.proyectoId;
  const desfavorecida = req.body.desfavorecida;
  console.log("lo que nos viene por body es:", req.body);
  
  // 1. Primero obtenemos todas las provincias
  Provincia.find({})
    .exec((err, provincias) => {
      if (err) {
        console.error('Error al obtener provincias:', err);
        return res.status(500).json({
          ok: false,
          mensaje: 'Error al cargar las provincias',
          err
        });
      }
      
      // Inicializar array de resultado - CAMBIADO DE const a let
      let resultado = [];
      let provinciasCompletadas = 0;
      
      // 2. Si no hay provincias, devolver resultado vacío
      if (provincias.length === 0) {
        return res.status(200).json({
          ok: true,
          data: resultado
        });
      }
      
      // 3. Para cada provincia, hacer una consulta independiente
      provincias.forEach(provincia => {
        const provinciaData = {
          provincia: provincia.provincia || provincia.nombreProvincia,
          hombres: [],
          mujeres: [],
          noBinario: [],
          total: []
        };
        
        // Construir el filtro para la consulta
        const filtro = { provincia: provincia._id};// Creamos la provincia como filtro
        // Si se proporciona proyectoId o desfavorecida, añadir al filtro
        if (proyectoId) {
          filtro.proyecto = proyectoId;
        }
        // Si se proporciona desfavorecida, añadir al filtro
        // Nota: Aquí asumimos que desfavorecida es un booleano o null/undefined
        if (desfavorecida === true || desfavorecida === false) {
          filtro.desfavorecida = desfavorecida;
        }
        
        // Realizar consulta para esta provincia específica
        console.log(`Consultando usuarios para el filtro:`, filtro);
        Usuario.find(filtro)
          .populate('proyecto')
          .populate('provincia')
          .populate('municipio')
          .populate('asistencia')
          .exec((err, usuarios) => {
            // console.log(`Usuarios encontrados para provincia ${provincia.provincia}:`, usuarios.length);
            if (err) {
              console.error(`Error al obtener usuarios para provincia ${provincia.provincia}:`, err);
              // Incrementar contador incluso si hay error para no bloquear la respuesta
              provinciasCompletadas++;
            } else {
              // Agrupar usuarios por género
              usuarios.forEach(usuario => {
                // Agregar al array total
                provinciaData.total.push(usuario);
                
                // Agregar a los arrays específicos por género
                if (usuario.genero === 'HOMBRE') {
                  provinciaData.hombres.push(usuario);
                } else if (usuario.genero === 'MUJER') {
                  provinciaData.mujeres.push(usuario);
                } else if (usuario.genero === 'NO BINARIO') {
                  provinciaData.noBinario.push(usuario);
                }
              });
              
              // Añadir esta provincia al resultado
              resultado.push(provinciaData);
              provinciasCompletadas++;
            }
            
            // Verificar si hemos completado todas las provincias
            if (provinciasCompletadas === provincias.length) {
              // Ahora es válido reasignar porque resultado es let
              resultado = resultado.filter(item => item && item.provincia);
              resultado.sort((a, b) => a.provincia.localeCompare(b.provincia));
              
              // Crear objeto para los totales generales
              const totalesGenerales = {
                provincia: "TOTAL GENERAL",
                hombres: [],
                mujeres: [],
                noBinario: [],
                total: []
              };
              
              // Calcular totales sumando de todas las provincias
              resultado.forEach(provinciaData => {
                // Agregar todos los usuarios a los arrays correspondientes
                provinciaData.hombres.forEach(usuario => totalesGenerales.hombres.push(usuario));
                provinciaData.mujeres.forEach(usuario => totalesGenerales.mujeres.push(usuario));
                provinciaData.noBinario.forEach(usuario => totalesGenerales.noBinario.push(usuario));
                provinciaData.total.forEach(usuario => totalesGenerales.total.push(usuario));
              });
              
              // Agregar los totales al final del resultado
              resultado.push(totalesGenerales);
              
              return res.status(200).json({
                ok: true,
                data: resultado
              });
            }
          });
      });
    });
});

module.exports = app;