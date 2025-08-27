const makeStockLogs = ({
  allPOI,
  allLI,
  warehouses,
  allMovedPStockPOI,
  unLinkedLineItemsOrders,
  unLinkedLineItemsReturns,
  ordersWithNoLinking,
}) => {
  // This is the Purchase Orders Items Formatted Data for increasing mutation
  const purchaseOrderItems = allPOI.map((el) => {
    return {
      happenedAt: new Date(el?.createdAt),
      status: "increased",
      purchase_order: el?.purchase_order
        ? {
            purchase_order_id: el?.purchase_order?.id,
            countingGroup: el?.purchase_order?.counting_group,
          }
        : null,
      type: "Purchase Order Item",
      reason: `Purchase Order-${el?.purchase_order?.id}`,
      warehouse_destination: el?.warehouse_destination?.name,
    };
  });

  // This the Line Items Formatted Data for decreasing mutation
  const alllineItems = allLI.map((el) => {
    return {
      happenedAt: new Date(el?.updatedAt),
      order:
        el?.order?.shopify_order_id && el?.order?.shopify_order_number
          ? {
              orderId: el?.order?.shopify_order_id || "",
              orderNumber: el?.order?.shopify_order_number || "",
              id: el?.order?.id,
            }
          : null,
      status: "decreased",
      type: "Line Item",
      reason: `Order-${
        el?.order?.shopify_order_number.includes("0000")
          ? `dummy-#${el?.order?.shopify_order_number}`
          : el?.order?.shopify_order_number
      }`,
      warehouse_destination: el?.order?.location_name,
    };
  });

  // This is the Formatted Data for the Stock that is moved to another location for increasing the mutation for that location
  const movedToStockPOI = allMovedPStockPOI.map((el) => ({
    happenedAt: new Date(el?.createdAt),
    status: "not affected",
    purchase_order: el?.purchase_orders_item.purchase_order
      ? {
          purchase_order_id: el?.purchase_orders_item.purchase_order?.id,
        }
      : null,
    type: "Moved Stock",
    reason: `This Stock is moved from ${el?.from_warehouse?.name}`,
    warehouse_destination: el?.to_warehouse?.name,
  }));

  // This is the Formatted Data for the Stock that is moved from this location to another for decreasing the mutation for this location
  const movedFromStockPOI = allMovedPStockPOI.map((el) => ({
    happenedAt: new Date(el?.createdAt),
    status: "decreased",
    purchase_order: el?.purchase_orders_item.purchase_order
      ? {
          purchase_order_id: el?.purchase_orders_item.purchase_order?.id,
        }
      : null,
    type: "Moved Stock",
    reason: `This Stock is moved to ${el?.to_warehouse?.name}`,
    warehouse_destination: el?.from_warehouse?.name,
  }));

  //This data is related to the orders that are not linked and are not returned
  const ordersWithNoLinkingData = ordersWithNoLinking.map((el) => ({
    happenedAt: new Date(el?.order?.createdAtShopifyWithTime),
    status: "not affected",
    order:
      el?.order?.shopify_order_id && el?.order?.shopify_order_number
        ? {
            orderId: el?.order?.shopify_order_id || "",
            orderNumber: el?.order?.shopify_order_number || "",
            id: el?.order?.id,
          }
        : null,
    type: "Line Item",
    reason: `This is without POI order-${el.order.shopify_order_number}`,
    warehouse_destination: el?.order?.location_name,
  }));

  // Merging all the data in one array
  const stockLogs = [
    ...alllineItems,
    ...purchaseOrderItems,
    ...movedToStockPOI,
    ...movedFromStockPOI,
    ...unLinkedLineItemsOrders,
    ...unLinkedLineItemsReturns,
  ];

  // This part is to group by Or separate the data according to its locations
  const groupedByStockLogs = {};
  const groupedByUndisputedLogs = {};

  if (warehouses) {
    warehouses.forEach((warehouse) => {
      if (warehouse.name) {
        groupedByStockLogs[warehouse.name] = [];
        groupedByUndisputedLogs[warehouse.name] = [];
      }
    });

    stockLogs.forEach((el) => {
      const warehouseName = el.warehouse_destination;
      if (groupedByStockLogs.hasOwnProperty(warehouseName)) {
        groupedByStockLogs[warehouseName].push(el);
      }
    });

    ordersWithNoLinkingData.forEach((el) => {
      const warehouseName = el.warehouse_destination;
      if (groupedByUndisputedLogs.hasOwnProperty(warehouseName)) {
        groupedByUndisputedLogs[warehouseName].push(el);
      }
    });
  }

  // This part is to sort the data according to it happened at time
  const sortedStockLogs = Object.keys(groupedByStockLogs).reduce(
    (acc, warehouse) => {
      acc[warehouse] = groupedByStockLogs[warehouse].sort((a, b) => {
        const dateA = a.happenedAt;
        const dateB = b.happenedAt;

        if (dateA.getTime() !== dateB.getTime()) {
          return dateA - dateB;
        }

        if (a.status === "increased" && b.status === "decreased") {
          return -1;
        } else if (a.status === "decreased" && b.status === "increased") {
          return 1;
        }

        return 0;
      });
      return acc;
    },
    {}
  );

  // This part is for sorting the order that are not linked neither they are returned
  const sortedOrdersWithNoLinking = Object.keys(groupedByUndisputedLogs).reduce(
    (acc, warehouse) => {
      acc[warehouse] = groupedByUndisputedLogs[warehouse].sort((a, b) => {
        const dateA = a.happenedAt;
        const dateB = b.happenedAt;

        return dateA - dateB;
      });
      return acc;
    },
    {}
  );

  // This part merges the sorted data of stock logs and orders without linking neither returned
  const mergedData = Object.keys(sortedStockLogs).reduce((acc, warehouse) => {
    acc[warehouse] = sortedStockLogs[warehouse].push(
      ...sortedOrdersWithNoLinking[warehouse]
    );
    return acc;
  }, {});

  // This part is where the data is merged for the consecutive same purchase order id and mutation is added in the data
  const mergedLogs = Object.keys(mergedData).reduce((acc, logs) => {
    let count = 0;
    let previousPoId = null;
    let currentNewVal = 0;

    acc[logs] = sortedStockLogs[logs].reduce((accLogs, el) => {
      const poId = el?.purchase_order?.purchase_order_id;

      if (poId === previousPoId && el?.type === "Purchase Order Item") {
        const previousLog = accLogs[accLogs.length - 1];
        const mutationChange =
          el.status === "increased" ? 1 : el.status === "not affected" ? 0 : -1;

        previousLog.mutation += mutationChange;
        previousLog.new += mutationChange;

        currentNewVal = previousLog.new;
      } else {
        count = currentNewVal;
        const previousStock = count;
        const mutationChange =
          el.status === "increased" ? 1 : el.status === "not affected" ? 0 : -1;
        const newStock = previousStock + mutationChange;

        accLogs.push({
          ...el,
          old: previousStock,
          mutation: newStock - previousStock,
          new: newStock,
        });

        previousPoId = poId;
        currentNewVal = newStock;
        count = newStock;
      }

      return accLogs;
    }, []);

    return acc;
  }, {});

  // The sorting is reversed to show the latest or current data on the top
  const reversedMergedLogs = Object.keys(mergedLogs).reduce(
    (acc, warehouse) => {
      acc[warehouse] = mergedLogs[warehouse].reverse();
      return acc;
    },
    {}
  );

  return reversedMergedLogs;
};

const getFormattedData = ({
  happenedAt,
  order,
  status,
  type,
  reason,
  warehouseDestination,
}) => {
  const formattedData = {
    happenedAt: new Date(happenedAt),
    order: order,
    status: status,
    type: type,
    reason: reason,
    warehouse_destination: warehouseDestination,
  };
  return formattedData;
};

module.exports = {
  makeStockLogs,
  getFormattedData,
};
