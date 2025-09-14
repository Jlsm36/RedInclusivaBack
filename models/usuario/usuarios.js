// POR AQUI NOS LLEGA LAS PETICIONES O PROPUESTAS DE TRABAJO DE LOS CLIENTES
const mongoose = require('mongoose');
const { Schema, model } = require('mongoose');
const uniqueValidator = require('mongoose-unique-validator');
const User = require('../../models/user/user');



// (Opcional) por si lo usas en validaciones
const provincia = {
  values: ['ALMERIA', 'GRANADA', 'JAEN', 'CORDOBA', 'SEVILLA', 'HUELVA', 'CADIZ', 'MALAGA'],
  message: '{VALUE} no es una PROVINCIA permitida'
};

const ModificationSchema = new Schema({
  type: { type: String, required: true }, // 'enviar','firmar','rechazar','editar', etc.
  field: String,
  from: Schema.Types.Mixed,
  to: Schema.Types.Mixed,
  by: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
  at: { type: Date, default: Date.now },
  note: String
}, { _id: false }); // El false significa que no crea tabla, solo un subdocumento

const ProjectRefSchema = new Schema({
  proyectoId: { type: Schema.Types.ObjectId, ref: 'Proyecto', required: true },
  enviadoPor: { type: Schema.Types.ObjectId, ref: 'User' },
  enviadoAt: { type: Date },
  firmadoPor: { type: Schema.Types.ObjectId, ref: 'Usuario' },
  firmadoAt: { type: Date },
  pdfPath: { type: String },
  observaciones: String,
  modificaciones: { type: [ModificationSchema], default: [] }
}, { _id: false }); // El false significa que no crea tabla, solo un subdocumento



const UsuarioSchema = new Schema({
  nombre: { type: String, required: [true, 'El nombre es necesario'] },
  apellidos: { type: String, required: [true, 'Los apellidos son necesarios'] },
  dni: { type: String, unique: true, required: [true, 'El dni es necesario'] },
  genero: { type: String, required: [true, 'El Género es necesario'] },

  provincia: { type: Schema.Types.ObjectId, ref: 'Provincia', required: [true, 'La provincia es necesaria'] },
  municipio: { type: Schema.Types.ObjectId, ref: 'Municipio', required: [true, 'El municipio es necesario'] },

  gradoDiscapacidad: { type: String, required: [true, 'El grado de Discapacidad es necesario'] },
  tipoDiscapacidad: { type: String, required: [true, 'El tipo de Discapacidad es necesario'] },

  fnacimiento: { type: Date, required: [true, 'La fecha nacimiento es necesaria'] },
  telefono: { type: String, required: [true, 'El teléfono es necesario'] },
  direccion: { type: String },
  cp: { type: String, required: [true, 'El código postal es necesario'] },
  email: { type: String },

  asistencia: [{ type: Schema.Types.ObjectId, ref: 'Asistencia' }],
  proyecto: {
    type: [{ type: Schema.Types.ObjectId, ref: 'Proyecto' }],
    validate: {
      validator: function (arr) {
        const ids = arr.map(p => String(p)); // recorro el array y convierto cada id a string
        return ids.length === new Set(ids).size; // comparo la longitud del array original con la longitud del Set (que elimina duplicados)
      },
      message: 'El array "proyecto" contiene proyectos duplicados.'
    }
  },
  proyectosFirmados: [{ type: Object }],
  projects: {
    type: [ProjectRefSchema],
    default: [],
    validate: {
      validator(arr) {
        const ids = arr.map(p => String(p.proyectoId));
        return ids.length === new Set(ids).size;
      },
      message: 'El array "projects" contiene proyectos duplicados.'
    }
  },

  user: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],

  fRegistro: { type: Date, required: true, default: () => new Date() },
  cuidador: { type: Boolean, required: true, default: false },
  desfavorecida: { type: Boolean, required: true, default: false },
  profilePhoto: { type: String },
  activo: { type: Boolean, required: true, default: true },

  // Campos normalizados para búsqueda
  nombreCompletoNormalizado: { type: String },
  nombreTokens: { type: [String] },
}, { timestamps: true }); // Por defecto, Mongoose añade createdAt y updatedAt !!!!!!!!

// Índice multiclave para acelerar búsquedas por tokens
UsuarioSchema.index({ nombreTokens: 1 });

// Plugin de mensajes de unique
UsuarioSchema.plugin(uniqueValidator, { message: 'El {PATH} ya está registrado en otro usuario.' });









// ---------- Utilidades de normalización ----------
function normalizarTexto(texto) {
  const s = (texto ?? '').toString();
  return s
    .normalize('NFD')
    // protege la ñ (minúscula y mayúscula) antes de quitar diacríticos
    .replace(/n\u0303/g, 'ñ')
    .replace(/N\u0303/g, 'Ñ')
    .replace(/[\u0300-\u036f]/g, '') // elimina el resto de diacríticos
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function construirFull(docParcial) {
  const nombre = normalizarTexto(docParcial.nombre);
  const apellidos = normalizarTexto(docParcial.apellidos);
  return [nombre, apellidos].filter(Boolean).join(' ');
}

function aTokens(full) {
  return full ? full.split(' ').filter(Boolean) : [];
}

// ---------- Hooks ----------

// save: siempre recalcula a partir de los campos actuales del doc
UsuarioSchema.pre('save', function (next) {
  const full = construirFull(this);
  this.nombreCompletoNormalizado = full;
  this.nombreTokens = aTokens(full);
  next();
});

// findOneAndUpdate / updateOne: lee el doc actual para combinar con lo que llega en el update
UsuarioSchema.pre('findOneAndUpdate', async function (next) {

  try {
    const update = this.getUpdate() || {};
    const $set = update.$set ?? update;
    const actual = await this.model.findOne(this.getQuery()).lean();
    const combinado = {
      ...actual,
      ...$set,
    };
    const full = construirFull(combinado);
    const tokens = aTokens(full);
    this.setUpdate({
      ...update,
      $set: {
        ...$set,
        nombreCompletoNormalizado: full,
        nombreTokens: tokens
      }
    });
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model('Usuario', UsuarioSchema);






// ANTIGUO

// const mongoose = require('mongoose');

// // Este pluging nos ayuda a controlar los errores de validaciones
// const uniqueValidator = require('mongoose-unique-validator');

// const Schema = mongoose.Schema;
// var provincia = {
//     values: ['ALMERIA', 'GRANADA', 'JAEN', 'CORDOBA', 'SEVILLA', 'HUELVA', 'CADIZ', 'MALAGA'],
//     message: '{VALUE} no es unA PROVINICA permitida'
//     };

// let usuarioSchema = new Schema({
//     nombre: {type: String, required: [true, 'El nombre es necesario']},
//     apellidos: {type: String, required: [true, 'Los apellidos son necesarios']},
//     dni: {type: String, unique:true, required: [true, 'El dni es necesario']},
//     genero: {type: String,required: [true, 'El Género es necesario']},
//     provincia: { type:Schema.Types.ObjectId, ref:'Provincia',required: [true, 'La provincia es necesaria']},
//     municipio: { type:Schema.Types.ObjectId, ref:'Municipio',required: [true, 'El minicipio es es necesario']},
//     gradoDiscapacidad: {type: String,required: [true, 'El grado de Discapacidad']},
//     tipoDiscapacidad: {type: String,required: [true, 'El tipo de Discapacidad es necesario']},
//     fnacimiento: {type: Date, required: [true, 'La fecha nacimiento es necesaria']}, // La fecha nacimiento es
//     telefono: {type: String,required: [true, 'El teléfono es necesario']},
//     direccion: {type: String,required: false},
//     cp: {type: String,required: [true, 'El código postal necesario']},
//     email: {type: String, required: false},
//     asistencia: [{ type:Schema.Types.ObjectId, ref:'Asistencia', required:false}],
//     proyecto:[{ type:Schema.Types.ObjectId, ref:'Proyecto', required:false}],
//     proyectosFirmados:[{type: Object,required:false}],
//     user: [{ type:Schema.Types.ObjectId, ref:'User', required:true}],
//     fRegistro: {type: Date, required:true, default :new Date()}, // Fecha cuando ingresamos la nota
//     cuidador: {type:Boolean, required:true, default: false},
//     desfavorecida: {type:Boolean, required:true, default: false},
//     profilePhoto: {type:String, required:false},
//     activo: {type:Boolean, required:true, default: true},
//     // Nuevo campo para búsquedas normalizadas
//     nombreCompletoNormalizado: {type: String, required: false},
//     nombreTokens: {type: [String], required: false},
// });

// // para asociar el pluging propio de mongoose
// usuarioSchema.plugin(uniqueValidator, { message: 'El {PATH} esta registrado en otro usuario. No se puede repetir.' });

// // Función para normalizar texto (quita acentos y pone en mayúsculas)
// function normalizarTexto(texto) {
//     return texto
//         ? texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim()
//         : '';
// }

// // Hook para crear el campo normalizado al guardar
// usuarioSchema.pre('save', function(next) {
//     this.nombreCompletoNormalizado = normalizarTexto(`${this.nombre} ${this.apellidos}`);
//     next();
// });

// // Hook para crear el campo normalizado al actualizar
// usuarioSchema.pre('findOneAndUpdate', function(next) {
//     const update = this.getUpdate();
//     if (update.nombre || update.apellidos) {
//         // Si alguno de los dos cambia, actualiza el campo normalizado
//         const nombre = update.nombre !== undefined ? update.nombre : this.getQuery().nombre;
//         const apellidos = update.apellidos !== undefined ? update.apellidos : this.getQuery().apellidos;
//         update.nombreCompletoNormalizado = normalizarTexto(`${nombre} ${apellidos}`);
//         this.setUpdate(update);
//     }
//     next();
// });

// module.exports = mongoose.model('Usuario', usuarioSchema);