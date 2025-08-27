module.exports = {
  orderCreatedAtShopify: "2024-06-23",
  deletedProductName: "Deleted Product",
  deletedProductId: 2436,
  customProductType: "Custom Product",
  emptyOrderForPOItems: null,
  emptyLineItemForPOItems: null,
  baseUrl: "https://ase.sneaqs.com/api",
  // baseUrl: "https://6dd9-182-189-27-125.ngrok-free.app/api",
  frontEndUrl: "https://ase.sneaqs.com",
  dumyImageUrl:
    "http://res.cloudinary.com/djxp0t8xl/image/upload/v1721404066/Sneaqs/zwdhkah7r8y3eynsmgpo.png",
  pushStockDefaultData: {
    reason: "correction",
    name: "available",
    referenceDocumentUri: null,
    ignoreCompareQuantity: true,
  },
  shopLocationId: "gid://shopify/Location/96357515564", /// Live store
  // shopLocationId: "gid://shopify/Location/92836725021", /// Dev store
  poItemsPopulateQuery: {
    variant: {
      fields: ["size", "id", "name", "image_url"],
      populate: {
        product: {
          fields: ["id", "image_url", "type"],
        },
      },
    },
    order: {
      fields: ["id", "shopify_order_number", "type"],
      populate: {
        counting_group: {
          fields: "*",
          populate: {
            warehouse_destination: {
              fields: "*",
            },
          },
        },
      },
    },
    line_item: {
      fields: ["id"],
    },
  },
};
