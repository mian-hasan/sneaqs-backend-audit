'use strict';

/**
 * webhook-configuration controller
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::webhook-configuration.webhook-configuration');
