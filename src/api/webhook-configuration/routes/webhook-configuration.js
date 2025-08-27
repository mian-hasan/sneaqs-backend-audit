'use strict';

/**
 * webhook-configuration router
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

module.exports = createCoreRouter('api::webhook-configuration.webhook-configuration');
