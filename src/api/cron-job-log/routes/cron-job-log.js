'use strict';

/**
 * cron-job-log router
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

module.exports = createCoreRouter('api::cron-job-log.cron-job-log');
