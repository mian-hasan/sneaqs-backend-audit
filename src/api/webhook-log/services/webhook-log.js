'use strict';

/**
 * webhook-log service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::webhook-log.webhook-log');
