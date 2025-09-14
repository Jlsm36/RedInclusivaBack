// POR AQUI NOS LLEGA LAS PETICIONES O PROPUESTAS DE TRABAJO DE LOS CLIENTES

const mongoose = require('mongoose');

// Este pluging nos ayuda a controlar los errores de validaciones
const uniqueValidator = require('mongoose-unique-validator');

const Schema = mongoose.Schema;





// uno: trae elvalor delcuestionario: Información aportada sobre el servicio
// dos: trae elvalor delcuestionario: Las propuestas han sido consensuadas contigo y te has sentido libre de opinar sobre el servicio y el personal  que te atiende.
// tres: trae elvalor delcuestionario: El personal designado en el servicio del que has sido beneficiario/a conoce la discapacidad y su experiencia ha sido positiva
// cuatro: trae elvalor delcuestionario: Ha mejorado tu autonomía o se han paliado en algún grado tus carencias desde la valoración inicial
// cinco: trae elvalor delcuestionario: Tu entorno/familia se ha te han referido la conveniencia del servicio.




let cuestionarioSchema = new Schema({
    // proyecto: {type:Schema.Types.ObjectId, ref:'Proyecto', required: [true, 'El id del proyecto es necesario']},
    asistencia: {type:Schema.Types.ObjectId, ref:'Asistencia', required: [true, 'El id de la asistencia es necesario']},
    // usuario: {type:Schema.Types.ObjectId, ref:'Usuario', required: [true, 'El id del usuario es necesario']}, // Es el cliente no el user !!!
    // provincia: { type:Schema.Types.ObjectId, ref:'Provincia',required: [true, 'La provincia es necesaria  necesarios']},
    // servicio: {type: String,required: [true, 'El servicio es necesario'], enum: serviciosValidos},
    // tipoAtencion: [{type: String,required: [true, 'El tipo de atención es  necesarios'], enum: atencionValidos}],
    // tipoAsistencia:{type: String,required: [true, 'El tipo de asistencia es  necesarios'], enum: aisitenciaValidos},
    fRegistro: {type: Date, required:true}, // Fecha cuando ingresamos la nota
    uno: {type: Number,required: [true, ' Cuestionario uno es  necesarios']},
    dos: {type: Number,required: [true, ' Cuestionario dos es  necesarios']},
    tres: {type: Number,required: [true, ' Cuestionario tres es  necesarios']},
    cuatro: {type: Number,required: [true, ' Cuestionario cuatro es  necesarios']},
    cinco: {type: Number,required: [true, ' Cuestionario cinco es  necesarios']},
    observaciones: {type: String,required: false},
    firmado: {type: Boolean, default: false, required: [true, 'La firma es necesaria necesaria']},
    user: { type:Schema.Types.ObjectId, ref:'User', required:true},
});

// para asociar el pluging propio de mongoose
cuestionarioSchema.plugin(uniqueValidator, { message: 'El {PATH} debe de ser único' });

module.exports = mongoose.model('Cuestionario', cuestionarioSchema);