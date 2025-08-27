"use strict";

/**
 * migration logs router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/migration-logs/delete-all",
      handler: "migration-log.deleteAll",
      config: {
        policies: [],
      },
    },
  ],
};
