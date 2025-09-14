const express = require('express');
const router = express.Router();
const Assistance = require('../../../models/aisitencia/aistencia');
// const jwt = require('jsonwebtoken');
const { verificaToken } = require('../../../middlewares/verificaToken');


router.get('/', verificaToken, async (req, res) => {

   try {
        const { period = 'last12days', projectId } = req.query;
        const selectedPeriod = period;
        const now = new Date();
        let startDate, endDate, formattedData;

        if (selectedPeriod === 'last12days') {
            startDate = new Date(now);
            startDate.setDate(now.getDate() - 11);
            endDate = now;
            formattedData = await getDayData(startDate, endDate, projectId);
        } else if (selectedPeriod === 'month') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = now;
            formattedData = await getDayData(startDate, endDate, projectId);
        } else if (selectedPeriod === 'year') {
            startDate = new Date(now.getFullYear(), 0, 1);
            endDate = now;
            formattedData = await getYearData(startDate, endDate, projectId);
        } else if (selectedPeriod === 'currentYear') {
            startDate = new Date(now.getFullYear(), 0, 1);
            endDate = now;
            formattedData = await getYearData(startDate, endDate, projectId);
        } else if (selectedPeriod === 'lastYear') {
            startDate = new Date(now.getFullYear() - 1, 0, 1);
            endDate = new Date(now.getFullYear() - 1, 11, 31);
            formattedData = await getYearData(startDate, endDate, projectId);
        } else {
            // Por defecto últimos 12 días
            startDate = new Date(now);
            startDate.setDate(now.getDate() - 11);
            endDate = now;
            formattedData = await getDayData(startDate, endDate, projectId);
        }

        res.json({
            success: true,
            message: 'Assistance activity chart loaded successfully',
            data: formattedData,
            total: formattedData.reduce((acc, item) => acc + item.total, 0)
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Error loading assistance activity chart',
            data: null,
            meta: err
        });
    }
});

function getDateArray(start, end) {
    const arr = [];
    let dt = new Date(start);
    while (dt <= end) {
        arr.push(dt.toISOString().slice(0, 10));
        dt.setDate(dt.getDate() + 1);
    }
    return arr;
}

function getMonthLabels() {
    return [
        'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
        'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
}

async function getYearData(startDate, endDate, projectId) {
    const monthLabels = getMonthLabels();
    const data = await Assistance.aggregate([
        {
            $match: {
                fAtencion: { $gte: startDate, $lte: endDate },
                ...(projectId && { id_proyecto: projectId })
            }
        },
        {
            $group: {
                _id: { $month: "$fAtencion" },
                total: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);
    const now = new Date();
    const currentMonth = now.getMonth();
    const formattedData = [];
    for (let i = 0; i <= currentMonth; i++) {
        const found = data.find(item => item._id === i + 1);
        formattedData.push({
            date: monthLabels[i],
            total: found ? found.total : 0
        });
    }
    return formattedData;
}
// --------------------------------------
//         FUNCIONES DE APOYO
// --------------------------------------

async function getDayData(startDate, endDate, projectId) {

    const match = {
        fAtencion: { $gte: startDate, $lte: endDate }
    };
    if (projectId) match.id_proyecto = projectId;

    const data = await Assistance.aggregate([
        { $match: match },
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$fAtencion" } },
                total: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    const dateArray = getDateArray(startDate, endDate);
    return dateArray.map(date => {
        const found = data.find(item => item._id === date);
        return {
            date,
            total: found ? found.total : 0
        };
    });
}


module.exports = router;