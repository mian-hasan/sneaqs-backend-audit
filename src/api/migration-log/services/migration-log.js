'use strict';

/**
 * migration-log service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::migration-log.migration-log');
