const express = require('express');
const router = express.Router();
const User = require('../../../models/usuario/usuarios');

router.get('/', async (req, res) => {
    console.log('Loading users count...');
    try {
        const filter = {};
        if (req.query.provincia) filter.provincia = req.query.provincia;
        if (req.query.proyecto) filter.proyecto = req.query.proyecto;

        const total = await User.countDocuments(filter);

        res.json({
            success: true,
            message: 'Users count loaded successfully',
            data: { total }
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Error loading users count',
            data: null,
            meta: err
        });
    }
});

module.exports = router;