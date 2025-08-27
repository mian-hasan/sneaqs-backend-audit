'use strict';

/**
 * webhook-trigger-log service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::webhook-trigger-log.webhook-trigger-log');
