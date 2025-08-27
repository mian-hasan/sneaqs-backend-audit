'use strict';

/**
 * variant-sync-queue service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::variant-sync-queue.variant-sync-queue');
