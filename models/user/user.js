var mongoose = require('mongoose');

// npm install mongoose-unique-validator --save
// Este pluging nos ayuda a controlar los errores de validaciones
var uniqueValidator = require('mongoose-unique-validator');

var Schema = mongoose.Schema;

// Para controlar los roles permitidos y no admintir masa que los que señalemos
var rolesValidos = {
    values: ['ADMIN_ROLE', 'USER_ROLE'],
    message: '{VALUE} no es un rol permitido'
    };
var puesto = {
    values: ['COORDINACION', 'TRABAJO SOCIAL', 'PSICOLOGIA', 'TERAPEUTA OCUPACIONAL', 'FISIOTERAPEUTA', 'ASISTENTE PERSONAL', 'TRANSPORTE', 'JURIDICO'],
    message: '{VALUE} no es unA PROVINICA permitida'
    };    

var userSchema = new Schema({
    nombre: { type: String, required:[true, 'El nombre es necesario'] },
    apellidos: { type: String, required:[true, 'El apellido es necesario'] },
    nick: { type: String, unique:true, required:[true, 'El nombre es necesario'] },
    email: { type:String, unique:true, required: [true, 'El correo es necesario']},
    puesto: [{ type:String, required: [true, 'El correo es necesario'], enum: puesto}],
    password: { type: String, required: [true, 'La contraseña es necesaria']},
    role: {type:String, required:true, default: 'USER_ROLE', enum: rolesValidos},
    activo: {type:Boolean, required:true, default: true},
    fechaAlta: {type:Date,required:true,default: new Date()},
    provinciasAutorizadas:[{ type:Schema.Types.ObjectId, ref:'Provincia',required: false}],
    proyectosAutorizados:[{ type:Schema.Types.ObjectId, ref:'Proyecto', required:false}],
    fechaUltimoAcceso: { type:Date,required:true,default: new Date()},
    // user: { type:Schema.Types.ObjectId, ref:'User', required:false},
},{timestamps: true});

// para asociar el pluging propio de mongoose
userSchema.plugin(uniqueValidator, {message: 'El {PATH} debe de ser único'} );

// Para poder trabajar con el esquema fuera hay que exportarlo
// Nombre que queremos que tenga el modelo y el objeto que queremos que relacione
module.exports = mongoose.model('User', userSchema);