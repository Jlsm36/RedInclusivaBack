const express = require('express');
const router = express.Router();


const inclusiveUsers = require('./inclusiveUsers-card');
const assistance = require('./assistence-card');
const assistanceActivityChart = require('./assistance-activity-chart');

// Monta cada subruta
router.use('/inclusive-users-card', inclusiveUsers);
router.use('/assistance-card', assistance);
router.use('/assistance-activity-chart', assistanceActivityChart);

module.exports = router;