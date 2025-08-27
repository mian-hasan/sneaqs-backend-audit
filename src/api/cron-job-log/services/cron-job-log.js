'use strict';

/**
 * cron-job-log service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::cron-job-log.cron-job-log');
