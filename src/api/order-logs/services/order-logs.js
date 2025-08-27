'use strict';

/**
 * order-logs service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::order-logs.order-logs');
