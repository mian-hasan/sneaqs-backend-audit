'use strict';

/**
 * un-synced-stock service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::un-synced-stock.un-synced-stock');
