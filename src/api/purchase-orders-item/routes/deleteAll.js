"use strict";

/**
 * purchase-orders-item router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/purchase-orders-items/delete-all",
      handler: "purchase-orders-item.deleteAll",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/stock-value",
      handler: "purchase-orders-item.stockValue",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/purchaseOrderItemJSON",
      handler: "purchase-orders-item.purchaseOrderItemJSON",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/linkingPoItems",
      handler: "purchase-orders-item.linkingPoItems",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/deletePoitems",
      handler: "purchase-orders-item.deletePoitems",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/unLinkPoitems",
      handler: "purchase-orders-item.unLinkPoitems",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/updatePoItemsUsingJson",
      handler: "purchase-orders-item.updatePoItemsUsingJson",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/unaccountedItems",
      handler: "purchase-orders-item.unaccountedItems",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getAllStockDetails",
      handler: "purchase-orders-item.getAllStockDetails",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getAllPoItemsThatNeedPrice",
      handler: "purchase-orders-item.getAllPoItemsThatNeedPrice",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/updatePoItemsWhileEditingPO",
      handler: "purchase-orders-item.updatePoItemsWhileEditingPO",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/updatePOItemsWhileCreatingPO",
      handler: "purchase-orders-item.updatePOItemsWhileCreatingPO",
      config: {
        policies: [],
      },
    },
  ],
};
