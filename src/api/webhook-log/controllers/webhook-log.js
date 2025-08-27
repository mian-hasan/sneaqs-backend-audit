'use strict';

/**
 * webhook-log controller
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::webhook-log.webhook-log');
