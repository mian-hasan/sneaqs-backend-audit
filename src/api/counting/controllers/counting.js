'use strict';

/**
 * counting controller
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::counting.counting');
