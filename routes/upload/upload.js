// const express = require('express');
// const multer = require('multer');
// const path = require('path');
// const fs = require('fs');
// const config = require('../../config/config');

// const router = express.Router();

// const storage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     const userId = req.body.userId;
//     const userFolder = path.join(config.STORAGE_BASE_PATH, `user_${userId}`);
//     fs.mkdirSync(userFolder, { recursive: true });
//     cb(null, userFolder);
//   },
//   filename: function (req, file, cb) {
//     const userId = req.body.userId;
//     const tipoArchivo = req.body.tipoArchivo;
//     const ext = path.extname(file.originalname);
//     cb(null, `${userId}-${tipoArchivo}${ext}`);
//   }
// });

// const upload = multer({ storage: storage });

// router.post('/', upload.single('archivo'), (req, res) => {
//   const userId = req.body.userId;
//   const tipoArchivo = req.body.tipoArchivo;
//   const ext = path.extname(req.file.originalname);
//   const rutaRelativa = `user_${userId}/${userId}-${tipoArchivo}${ext}`;
//   res.json({ ok: true, ruta: rutaRelativa });
// });

// module.exports = router;