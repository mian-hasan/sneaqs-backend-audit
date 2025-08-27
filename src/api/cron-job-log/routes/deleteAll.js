"use strict";

/**
 * cron job logs router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/cron-job-logs/delete-all",
      handler: "cron-job-log.deleteAll",
      config: {
        policies: [],
      },
    },
  ],
};
