// POR AQUI NOS LLEGA LAS PETICIONES O PROPUESTAS DE TRABAJO DE LOS CLIENTES

const mongoose = require('mongoose');

// Este pluging nos ayuda a controlar los errores de validaciones
const uniqueValidator = require('mongoose-unique-validator');

const Schema = mongoose.Schema;


var serviciosValidos = {
    values: ['TRABAJO SOCIAL', 'PSICOLOGIA', 'TERAPEUTA OCUPACIONAL', 'FISIO/REHABILITACION', 'TRANSPORTE', 'ASISTENTE PERSONAL', 'SERVICIO JURIDICO'],
    message: '{VALUE} no es un SERVICIO permitido'
    };

var atencionValidos = {
    values: ['A.SOCIAL', 'A.FORMACION Y EMPLEO', 'A.GESTIONES', 'AVBD', 'A.JURIDICA','ESTIMULACION COGNITIVA','OCIO','SALUD'],
    message: '{VALUE} no es una ATENCION permitida'
    };
var aisitenciaValidos = {
    values: ['INDIVIDUAL','GRUPAL'],
    message: '{VALUE} no es una ASISTENCIA permitida'
    };

var actividadValidos = {
    values: ['TAREAS PERSONALES', 'TRAMITES DE TRABAJO', 'TRAMITES ADMINISTRATIVOS', 'ACOMPAÑAMIENTO', 'HOGAR'],
     message: '{VALUE} no es una ACTIVIDAD permitida'
    };

var provinciasValidas = {
        values: ['ALMERIA', 'GRANADA', 'JAEN', 'CORDOBA', 'SEVILLA', 'HUELVA', 'CADIZ', 'MALAGA'],
        message: '{VALUE} no es una PROVINICA permitida'
    };
var tipoContinuidadValidos = {
    values: ['A.ESPORADICA', 'A.CONTINUADA', null],
    message: '{VALUE} no es un Tipo Continuidad válido'
};    



let asistenciaSchema = new Schema({
    id_proyecto: {type:Schema.Types.ObjectId, ref:'Proyecto', required: [true, 'El id del proyecto es necesario']},
    usuario: {type:Schema.Types.ObjectId, ref:'Usuario', required: [true, 'El id del usuario es necesario']}, // Es el cliente no el user !!!
    provincia: { type:Schema.Types.ObjectId, ref:'Provincia',required: [true, 'La provincia es necesaria  necesarios']},
    horas: {type: String,required: [true, 'Las horas son necesarias']},
    fAtencion: {type: Date,required: [true, 'La fecha de Atención es necesaria']},
    servicio: {type: String,required: [true, 'El servicio es necesario'], enum: serviciosValidos},
    tipoContinuidad: {type: String,required: [false, 'El servicio es necesario'], enum: tipoContinuidadValidos},
    // tipoAtencion: [{type: String,required: [true, 'El tipo de atención es  necesarios'], enum: atencionValidos}],
    tipoAsistencia:{type: String,required: [true, 'El tipo de asistencia es  necesarios'], enum: aisitenciaValidos},
    // tipoActividad:{type: String,required: [false, 'El tipo de actividad es  necesaria'], enum: actividadValidos},
    // cuestionario: {type:Schema.Types.ObjectId, ref:'Cuestionario', required: false}, // Se elimina popr orden de Alejandra el 23/10/2023
    fRegistro: {type: Date, required:true}, // Fecha cuando ingresamos la nota
    observaciones: {type: String,required: false},
    firmado: {type: Boolean, default: false, required: [true, 'La firma es necesaria necesaria']},
    user: { type:Schema.Types.ObjectId, ref:'User', required:true},
    active: { type: Boolean, default: true } // si el user borra la asistecnia, no se borra de la BBDD, solo se desactiva
});

// para asociar el pluging propio de mongoose
asistenciaSchema.plugin(uniqueValidator, { message: 'El {PATH} debe de ser único' });



// Esto es para invocar el método desde fuera y devuelve solo los activos
asistenciaSchema.statics.findActive = function (query) {
  return this.find({ ...query, active: true });
};

module.exports = mongoose.model('Asistencia', asistenciaSchema);