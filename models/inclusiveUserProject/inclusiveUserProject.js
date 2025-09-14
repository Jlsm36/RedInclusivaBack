// TODO: ESTO ESTÁ PENDIENTE DE ECHARLO A FUNCIONAR. 

// models/InclusiveUserProject.js
import mongoose from "mongoose";
import { Asistencia } from "../../models/aisitencia/aistencia"; // Importamos el modelo Asistencia para validaciones

const { Schema, model, Types } = mongoose;

/* =========================
         Subesquemas 
   ========================= */
const HistorySchema = new Schema({
  timestamp:      { type: Date, default: Date.now }, // Fecha y hora del cambio
  action:  { type: String, required: true, enum: ["added", "updated", "signed", "methodChanged", "revoked", "removed"] }, // solo admite estos valores
  userId: { type: Types.ObjectId, ref: "User", required: true }, // Quién hizo el cambio
  fields:  { type: [String], default: [] },   // nombres de campos tocados
  note:    { type: String }                  // nota opcional
}, { _id: false });

const SignaturePdfSchema = new Schema({
  url:        { type: String },
  fileId:     { type: String },  // GridFS id o S3 key
  hash:       { type: String },  // Huella digital sha256:...
  mime:       { type: String },  // Es el tipo MIME del archivo estandar para describir el formato ej. application/pdf
  size:       { type: Number },  // Tamaño en bytes
  uploadedAt: { type: Date },    // Fecha de subida
  uploadedBy: { type: Types.ObjectId, ref: "User" } // Quién subió el PDF
}, { _id: false }); // No creamos _id para subdocumento anidado sería una tabla innecesaria ya que es único por relación

const SignatureExternalSchema = new Schema({
  provider:   { type: String },              // ej. DocuSign / FirmaAndalucía
  reference:  { type: String },              // id externo
  url:        { type: String }               // enlace de verificación
}, { _id: false }); // No creamos _id para subdocumento anidado sería una tabla innecesaria ya que es único por relación

const SignatureSchema = new Schema({
  method:   { type: String, enum: ["none","pdf","paper","external","tablet"], default: "none" },
  signedAt: { type: Date },
  signedBy: { type: Types.ObjectId, ref: "User" },
  pdf:      { type: SignaturePdfSchema, default: null },      // detalles del PDF firmado (si method=pdf)
  external: { type: SignatureExternalSchema, default: null }, // detalles de firma externa (si method=external)
  note:     { type: String }                 // p. ej. "firmado en papel y archivado físicamente"
}, { _id: false }); // No creamos _id para subdocumento anidado sería una tabla innecesaria ya que es único por relación



/* =========================
   Esquema principal
   ========================= */
const inclusiveUserProjectSchema = new Schema({
  tenantId:  { type: String, required: true, index: true },

  inclusiveUserId:    { type: Types.ObjectId, ref: "InclusiveUser", required: true, index: true }, // referencia al usuario 
  projectId: { type: Types.ObjectId, ref: "Project",       required: true, index: true }, // referencia al proyecto

  // Estado de la relación
  state:     { type: String, enum: ["pending","signed","revoked","removed"], default: "pending", index: true },

  // Firma (objeto único con detalle del método/evidencia)
  signature: { type: SignatureSchema, default: () => ({}) },

  // Historial 
  history:   { type: [HistorySchema], default: [] },

  // Control optimista manual
  version:   { type: Number, default: 1 }, // IMPORTANTE !!:  sirve para que nadie machaque sin querer el trabajo de otro. Es un candado suave: detecta conflictos, no bloquea, y mantiene la integridad del flujo de firma.

  // Metadatos
  createdAt: { type: Date, default: Date.now },
  createdBy: { type: Types.ObjectId, ref: "User" },
  updatedAt: { type: Date, default: Date.now },
  updatedBy: { type: Types.ObjectId, ref: "User" },

  // Soft delete de la relación (opcional)
  deletedAt: { type: Date },
  deletedBy: { type: Types.ObjectId, ref: "User" }
}, {
  versionKey: false, // Eliminamos el __v de mongoose crea por defecto
  minimize: true,    // No guarda objetos vacíos
  strict: "throw"    // Lanza error si se intenta guardar un campo no definido en el esquema
});

/* =====================================================
             IMPORTANTISIMO !!  Índices
   ===================================================== */

// 1) Un usuario no puede tener el mismo proyecto dos veces
inclusiveUserProjectSchema.index(
  { tenantId: 1, userId: 1, projectId: 1 },
  { unique: true, name: "uq_tenant_user_project" }
);

// 2) Consultas por proyecto + estado (muy común)
inclusiveUserProjectSchema.index(
  { tenantId: 1, projectId: 1, state: 1, userId: 1 },
  { name: "ix_proj_state_user" }
);

// 3) Consultas por método de firma (pdf/paper/...)
inclusiveUserProjectSchema.index(
  { tenantId: 1, projectId: 1, "signature.method": 1, userId: 1 },
  { name: "ix_proj_signature_method_user" }
);

// 4) (Opcional) Índice parcial para “tiene PDF subido”
inclusiveUserProjectSchema.index(
  { tenantId: 1, projectId: 1 },
  {
    name: "ix_proj_pdf_only",
    partialFilterExpression: {
      "signature.method": "pdf",
      "signature.pdf.fileId": { $exists: true }
    }
  }
);

/* ========================================
        Validaciones de coherencia
   ========================================
Son reglas de negocio que deben cumplirse para que los datos tengan sentido.
MongoDB por sí mismo no valida lógica compleja, así que la ponemos en Mongoose usando un hook pre("validate").*/


inclusiveUserProjectSchema.pre("validate", function(next) {
  const s = this.signature || {};

  // state=signed ⇒ requiere signedAt + signedBy
  if (this.state === "signed" && (!s.signedAt || !s.signedBy)) {
    return next(new Error("state 'signed' requiere signature.signedAt y signature.signedBy"));
  }

  // method=pdf ⇒ debe existir pdf.fileId; si no es pdf ⇒ pdf debe ser null
  if (s.method === "pdf") {
    if (!s.pdf || !s.pdf.fileId) {
      return next(new Error("signature.method='pdf' requiere signature.pdf.fileId"));
    }
  } else if (s.pdf) {
    this.signature.pdf = null;
  }

  // method!=external ⇒ external debe ser null
  if (s.method !== "external" && s.external) {
    this.signature.external = null;
  }

  next();
});

/* =========================
   Hooks utilitarios
   ========================= */

// Actualiza updatedAt automáticamente en updates por save()
inclusiveUserProjectSchema.pre("save", function(next) {
  this.updatedAt = new Date();
  next();
});

/* =========================
   Métodos / estáticos de servicio
   ========================= */

// Añadir entrada en history con recorte a N últimos
function pushHistory(updateOps, event, limit = 10) {
  updateOps.$push = updateOps.$push || {};
  updateOps.$push.history = {
    $each: [event],
    $slice: -limit
  };
}

// Firma por PDF (update atómico con control optimista por version)
inclusiveUserProjectSchema.statics.signWithPdf = async function ({
  tenantId, userId, projectId, actorId, pdf, expectedVersion
}) {
  const now = new Date();
  const update = {
    $set: {
      state: "signed",
      "signature.method": "pdf",
      "signature.signedAt": now,
      "signature.signedBy": actorId,
      "signature.pdf": {
        url: pdf.url,
        fileId: pdf.fileId,
        hash: pdf.hash,
        mime: pdf.mime,
        size: pdf.size,
        uploadedAt: now,
        uploadedBy: actorId
      },
      updatedAt: now,
      updatedBy: actorId
    },
    $inc: { version: 1 }
  };
  pushHistory(update, {
    ts: now, action: "signed", actorId,
    fields: ["state","signature.method","signature.signedAt","signature.signedBy","signature.pdf"]
  });

  const doc = await this.findOneAndUpdate(
    { tenantId, userId, projectId, version: expectedVersion, state: { $ne: "removed" } },
    update,
    { new: true }
  );
  if (!doc) {
    const err = new Error("Conflicto de versión o relación inexistente");
    err.status = 409;
    throw err;
  }
  return doc;
};

// Cambiar método de firma (p.ej. pdf → paper)
inclusiveUserProjectSchema.statics.changeMethod = async function ({
  tenantId, userId, projectId, actorId, method, note, external, expectedVersion
}) {
  const now = new Date();
  const setOps = {
    "signature.method": method,
    "signature.signedAt": now,
    "signature.signedBy": actorId,
    "signature.note": note ?? null,
    updatedAt: now,
    updatedBy: actorId
  };

  if (method === "external") {
    setOps["signature.external"] = external || null;
  } else {
    setOps["signature.external"] = null;
  }
  // si no es pdf, garantizamos pdf=null (coherencia)
  if (method !== "pdf") {
    setOps["signature.pdf"] = null;
  }

  const update = { $set: setOps, $inc: { version: 1 } };
  pushHistory(update, {
    ts: now, action: "methodChanged", actorId,
    fields: ["signature.method","signature.note","signature.external","signature.pdf","signature.signedAt","signature.signedBy"]
  });

  const doc = await this.findOneAndUpdate(
    { tenantId, userId, projectId, version: expectedVersion, state: { $ne: "removed" } },
    update,
    { new: true }
  );
  if (!doc) {
    const err = new Error("Conflicto de versión o relación inexistente");
    err.status = 409;
    throw err;
  }
  return doc;
};

// Revocar la relación/firma
inclusiveUserProjectSchema.statics.revoke = async function ({
  tenantId, userId, projectId, actorId, reason, expectedVersion
}) {
  // 1. Comprobar si existen asistencias activas
  const asistenciasActivas = await Asistencia.find({
    usuario: userId,
    id_proyecto: projectId,
    delete: false  // Ajusta el campo/valor según tu modelo de asistencia
  });

  if (asistenciasActivas.length > 0) {
    const err = new Error("No se puede revocar la relación: existen asistencias activas asociadas a este usuario y proyecto.");
    err.status = 409;
    throw err;
  }

  // 2. Si no hay asistencias activas, procede con la revocación (como ya tienes)
  const now = new Date();
  const update = {
    $set: {
      state: "revoked",
      "signature.note": reason ?? "revocado",
      updatedAt: now,
      updatedBy: actorId
    },
    $inc: { version: 1 }
  };
  pushHistory(update, {
    ts: now, action: "revoked", actorId,
    fields: ["state","signature.note"]
  });

  const doc = await this.findOneAndUpdate(
    { tenantId, userId, projectId, version: expectedVersion, state: { $ne: "removed" } },
    update,
    { new: true }
  );
  if (!doc) {
    const err = new Error("Conflicto de versión o relación inexistente");
    err.status = 409;
    throw err;
  }
  return doc;
};

// Eliminación lógica de la relación
inclusiveUserProjectSchema.statics.softRemove = async function ({
  tenantId, userId, projectId, actorId, expectedVersion
}) {
  const now = new Date();
  const update = {
    $set: {
      state: "removed",
      deletedAt: now,
      deletedBy: actorId,
      updatedAt: now,
      updatedBy: actorId
    },
    $inc: { version: 1 } // Incrementamos versión para evitar que alguien vuelva a firmar o modificar una relación eliminada
  };
  pushHistory(update, {
    ts: now, action: "removed", actorId,
    fields: ["state","deletedAt","deletedBy"]
  });

  const doc = await this.findOneAndUpdate(
    { tenantId, userId, projectId, version: expectedVersion },
    update,
    { new: true }
  );
  if (!doc) {
    const err = new Error("Conflicto de versión o relación inexistente");
    err.status = 409;
    throw err;
  }
  return doc;
};

// Transform opcional (limpiar nulls, etc.)
inclusiveUserProjectSchema.set("toJSON", {
  transform: (_doc, ret) => {
    // elimina nulls vacíos para salida más limpia (opcional)
    if (ret.signature && !ret.signature.external) delete ret.signature.external;
    if (ret.signature && !ret.signature.pdf)      delete ret.signature.pdf;
    return ret;
  }
});

export const InclusiveUserProject = model("InclusiveUserProject", inclusiveUserProjectSchema);
