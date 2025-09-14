const express = require('express');
const router = express.Router();
const Assistance = require('../../../models/aisitencia/aistencia');

router.get('/', async (req, res) => {
    console.log('Loading assistance count...');
    try {
        const filter = {};
        if (req.query.usuario) filter.usuario = req.query.usuario;
        if (req.query.proyecto) filter.id_proyecto = req.query.proyecto;
        if (req.query.provincia) filter.provincia = req.query.provincia;
        // Añade más filtros si lo necesitas

        const total = await Assistance.countDocuments(filter);

        res.json({
            success: true,
            message: 'Assistance count loaded successfully',
            data: { total }
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Error loading assistance count',
            data: null,
            meta: err
        });
    }
});

module.exports = router;