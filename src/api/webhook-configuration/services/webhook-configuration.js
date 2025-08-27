'use strict';

/**
 * webhook-configuration service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::webhook-configuration.webhook-configuration');
