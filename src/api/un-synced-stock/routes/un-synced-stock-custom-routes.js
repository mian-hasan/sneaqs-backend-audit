"use strict";

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/unSyncedStock",
      handler: "un-synced-stock.unSyncedStock",
      config: {
        polices: [],
      },
    },
    {
      method: "POST",
      path: "/fixUnSyncedStock",
      handler: "un-synced-stock.fixUnSyncedStock",
      config: {
        polices: [],
      },
    },
  ],
};
