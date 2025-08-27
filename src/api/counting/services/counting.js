'use strict';

/**
 * counting service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::counting.counting');
