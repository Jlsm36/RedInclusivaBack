const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AssistanceEventSchema = new Schema({
    assistanceId: { type: Schema.Types.ObjectId, ref: 'Asistencia', required: true },
    action: { type: String, required: true }, // 'create', 'update', 'delete'
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now },
    beforeChanges: { type: Object },   // Previous state
    afterChanges: { type: Object },    // New state
    description: { type: String },
    ip: { type: String, required: false },
    userAgent: { type: String, required: false },
    reason: { type: String, required: false }
});

module.exports = mongoose.model('AssistanceEvent', AssistanceEventSchema);