//======================================================
//                GET ALL USERS
//======================================================
const express = require('express');
const router = express.Router();
const User = require('../../models/user/user'); // Adjust the path as necessary

router.get('/', async (req, res) => {
    // console.log('GET /user');
    try {
        const users = await User.find({})
            .populate('provinciasAutorizadas')
            .populate('proyectosAutorizados');
        const total = await User.countDocuments({});
        res.status(200).json({
            success: true,
            message: "Usuarios cargados correctamente",
            data: { users, total }
        });
    } catch (err) {
        res.status(500).json({
            ok: false,
            mensaje: 'Error loading users',
            errors: err
        });
    }
});

module.exports = router;