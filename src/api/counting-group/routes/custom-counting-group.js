"use strict";

/**
 * counting-group custom router
 */

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/singleCountingGroupData",
      handler: "counting-group.singleCountingGroupData",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/counting-group/adjustStock",
      handler: "counting-group.adjustStock",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/counting-group/createCountingGroupAlongWithCountings",
      handler: "counting-group.createCountingGroupAlongWithCountings",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/singleCountingGroupData/to-excel",
      handler: "counting-group.downloadToExcel",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/unKnownProductType/to-excel",
      handler: "counting-group.unKnownProductTypeToExcel",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/createAndUpdateCountings",
      handler: "counting-group.createAndUpdateCountings",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getUnScannedStockInCountingGroup",
      handler: "counting-group.getUnScannedStockInCountingGroup",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/removeOrdersFromCountingGroup",
      handler: "counting-group.removeOrdersFromCountingGroup",
      config: {
        policies: [],
      },
    },
  ],
};
