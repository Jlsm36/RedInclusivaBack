const express = require('express');
const router = express.Router();
const AssistanceEvent = require('../../models/aisitencia/asistenciaEvent');

router.get('/', async (req, res) => {
    try {
        const assistanceEvents = await AssistanceEvent.find({ assistanceId: req.query.assistanceId })
            .sort({ date: 1 })
            .populate('user');

        if (!assistanceEvents || assistanceEvents.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No events found for the provided assistanceId"
            });
        }

        res.json({
            success: true,
            message: "Asistencia cargada correctamente",
            data: {assistanceEvents}
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Error loading assistance history',
            error: err
        });
    }
});

module.exports = router;