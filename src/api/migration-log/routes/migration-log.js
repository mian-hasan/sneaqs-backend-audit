'use strict';

/**
 * migration-log router
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

module.exports = createCoreRouter('api::migration-log.migration-log');
