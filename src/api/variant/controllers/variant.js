// @ts-nocheck
"use strict";

const {
  adjustStockOverShopify,
} = require("../../stock-log/controllers/stock-log");

const axios = require("axios");
const {
  deletedProductName,
  deletedProductId,
  dumyImageUrl,
} = require("../../../constants");
const {
  handleShiftCountingsAndLineItems,
} = require("../services/custom-variant");

/**
 * variant controller
 */

const { createCoreController } = require("@strapi/strapi").factories;

module.exports = createCoreController("api::variant.variant", ({ strapi }) => ({
  async variantsJSON(ctx) {
    const data = await strapi.entityService.findMany(
      "api::variant.variant",
      ctx.query
    );
    ctx.body = JSON.stringify(
      data.map((el) => ({
        // @ts-ignore
        ...el,
      }))
    );
  },

  async updateVariantFromJson(ctx) {
    // @ts-ignore
    const variantData = ctx.request.body.data;

    let failedBarcodes = [];
    for (let i = 0; i < variantData.length; i++) {
      const element = variantData[i];
      try {
        const res = await strapi.entityService.update(
          "api::variant.variant",
          element.id,
          {
            data: {
              ...element,
              barcode: element.barcode ? String(element.barcode) : null,
            },
          }
        );
      } catch (error) {
        failedBarcodes.push({
          sku: element.sku,
          barcode: element.barcode,
        });
      }
      continue;
    }

    ctx.body = failedBarcodes;
  },

  async deleteVariants(ctx) {
    const variants = await strapi.entityService.findMany(
      "api::variant.variant",
      {
        filters: {
          id: {
            $gte: 18331,
          },
          purchase_orders_items: {
            id: {
              $null: true,
            },
          },
          shopify_variant_id: {
            $null: true,
          },
        },
      }
    );
    console.log("🔥💸🌏:::::>>>>", variants);
    ctx.body = variants;
  },

  async checkVariantsForOWPO(ctx) {
    const strapiProductObject = (
      response,
      lineItem,
      productId,
      productType,
      lineItemId,
      orderLocation,
      name,
      image_url
    ) => {
      const returnQuantity = Math.abs(
        lineItem.agreements
          .filter(
            (el) => el.actionType === "RETURN" && el.lineType === "PRODUCT"
          )
          .map((el) => el.quantity)
          .reduce((a, b) => a + b, 0)
      );

      const pendingItemsNeedTobeLinked =
        lineItem.quantity -
        lineItem.purchase_orders_items.length -
        returnQuantity;

      const strapiProduct = {
        id: Array.isArray(response) ? response[0]?.id : response?.id,
        title: name,
        product_id: productId,
        image: image_url,
        size: Array.isArray(response) ? response[0]?.size : response?.size,
        sku: Array.isArray(response) ? response[0]?.sku : response?.sku,
        price: Array.isArray(response) ? response[0]?.price : response?.price,
        variant_id: Array.isArray(response) ? response[0]?.id : response?.id,
        quantity: pendingItemsNeedTobeLinked,
        order_id: lineItem.order.id,
        salePrice: lineItem.price,
        lineItemId: lineItemId,
        productType: productType,
        purchasePrice: 0,
        paymentType: "VAT",
        destination: orderLocation?.[0]?.id,
        location_name: orderLocation?.[0]?.name,
      };
      return strapiProduct;
    };

    const lineItemIds = ctx.request.body.data.lineItemIds;

    const strapiProducts = [];

    for (let i = 0; i < lineItemIds.length; i++) {
      const lineItemId = lineItemIds[i];
      const lineItem = await strapi.entityService.findOne(
        "api::line-item.line-item",
        lineItemId,
        {
          populate: {
            order: {
              fields: ["id", "location_name", "pos_location", "sourceName"],
            },
            purchase_orders_items: {
              fields: ["id"],
            },
            agreements: {
              fields: ["actionType", "lineType", "quantity"],
            },
          },
        }
      );

      const orderLocation = await strapi.entityService.findMany(
        "api::warehouse-destination.warehouse-destination",
        {
          filters: {
            name:
              lineItem.order.sourceName === "web"
                ? lineItem.fulfillmentLocation || lineItem.order.location_name
                : lineItem.fulfillmentLocation || lineItem.order.pos_location,
          },
        }
      );
      let strapiProduct;
      if (lineItem.variant_id && !lineItem.variant_id.includes("null")) {
        const variantRes = await strapi.entityService.findMany(
          "api::variant.variant",
          {
            filters: {
              shopify_variant_id: {
                $eq: lineItem.variant_id,
              },
            },
            populate: {
              product: {
                fields: ["name", "image_url", "type", "id"],
              },
            },
          }
        );

        if (variantRes.length > 0) {
          strapiProduct = strapiProductObject(
            variantRes,
            lineItem,
            variantRes[0]?.product?.id,
            variantRes[0]?.product?.type,
            lineItemId,
            orderLocation,
            variantRes[0]?.name || variantRes[0]?.product?.name,
            variantRes[0]?.image_url || variantRes[0]?.product?.image_url
          );
        } else {
          const createVariantRes = await strapi.entityService.create(
            "api::variant.variant",
            {
              data: {
                sku: lineItem.sku || "",
                type: "DELETED PRODUCT",
                product: deletedProductId,
                publishedAt: new Date(),
                shopify_variant_id: lineItem.variant_id,
                shopify_product_id: lineItem?.product_id,
                name: lineItem?.title,
                image_url: lineItem?.image_url,
                size: lineItem.size,
              },
              populate: {
                product: {
                  fields: ["name", "image_url", "type", "id"],
                },
              },
            }
          );
          strapiProduct = strapiProductObject(
            createVariantRes,
            lineItem,
            createVariantRes.product.id,
            createVariantRes.product.type,
            lineItemId,
            orderLocation,
            lineItem?.title,
            lineItem?.image_url
          );
        }
      } else {
        if (lineItem.product_id && !lineItem.product_id.includes("null")) {
          let createVariantRes;
          createVariantRes = (
            await strapi.entityService.findMany("api::variant.variant", {
              filters: {
                shopify_product_id: {
                  $eq: lineItem.product_id,
                },
                sku: {
                  $eq: lineItem.sku,
                },
              },
              populate: {
                product: {
                  fields: ["name", "image_url", "type", "id"],
                },
              },
            })
          )[0];

          !createVariantRes &&
            (createVariantRes = await strapi.entityService.create(
              "api::variant.variant",
              {
                data: {
                  sku: lineItem.sku || "",
                  type: "DELETED PRODUCT",
                  product: deletedProductId,
                  publishedAt: new Date(),
                  shopify_product_id: lineItem?.product_id,
                  name: lineItem?.title,
                  image_url: lineItem?.image_url,
                },
                populate: {
                  product: {
                    fields: ["name", "image_url", "type", "id"],
                  },
                },
              }
            ));
          strapiProduct = strapiProductObject(
            createVariantRes,
            lineItem,
            createVariantRes?.product?.id,
            createVariantRes?.product?.type,
            lineItemId,
            orderLocation,
            lineItem?.title,
            lineItem?.image_url
          );
        } else {
          if (lineItem.sku) {
            let createVariantRes;
            createVariantRes = (
              await strapi.entityService.findMany("api::variant.variant", {
                filters: {
                  sku: {
                    $eq: lineItem.sku,
                  },
                  type: {
                    $eq: "DELETED PRODUCT",
                  },
                },
                populate: {
                  product: {
                    fields: ["name", "image_url", "type", "id"],
                  },
                },
              })
            )[0];

            !createVariantRes &&
              (createVariantRes = await strapi.entityService.create(
                "api::variant.variant",
                {
                  data: {
                    sku: lineItem.sku || "",
                    type: "DELETED PRODUCT",
                    product: deletedProductId,
                    publishedAt: new Date(),
                    name: lineItem?.title,
                    image_url: lineItem?.image_url,
                    size: lineItem.size,
                  },
                  populate: {
                    product: {
                      fields: ["name", "image_url", "type", "id"],
                    },
                  },
                }
              ));

            strapiProduct = strapiProductObject(
              createVariantRes,
              lineItem,
              createVariantRes.product.id,
              createVariantRes.product.type,
              lineItemId,
              orderLocation,
              lineItem?.title,
              lineItem?.image_url
            );
          } else {
            let productRes = (
              await strapi.entityService.findMany("api::product.product", {
                filters: {
                  name: {
                    $eq: lineItem.name,
                  },
                  type: {
                    $eq: "Custom Product",
                  },
                },
              })
            )[0];

            !productRes &&
              (productRes = await strapi.entityService.create(
                "api::product.product",
                {
                  data: {
                    name: lineItem.title,
                    image_url: dumyImageUrl,
                    type: "Custom Product",
                    publishedAt: new Date(),
                  },
                }
              ));

            let variantRes = (
              await strapi.entityService.findMany("api::variant.variant", {
                filters: {
                  product: {
                    id: {
                      $eq: productRes.id,
                    },
                  },
                },
              })
            )[0];

            !variantRes &&
              (variantRes = await strapi.entityService.create(
                "api::variant.variant",
                {
                  data: {
                    type: "Custom Product",
                    product: productRes.id,
                    sku: "Custom Product",
                    name: lineItem.title,
                    image_url: dumyImageUrl,
                    publishedAt: new Date(),
                  },
                }
              ));

            strapiProduct = strapiProductObject(
              variantRes,
              lineItem,
              productRes.id,
              productRes.type,
              lineItemId,
              orderLocation,
              lineItem.title,
              dumyImageUrl
            );
          }
        }
      }
      if (strapiProduct) {
        strapiProducts.push(strapiProduct);
      }
    }
    ctx.body = strapiProducts;
    return strapiProducts;
  },

  async getDuplicatedBarcodeVariantData(ctx) {
    const repeatedBarcodes = await strapi.db.connection
      .select("barcode")
      .count("barcode as count")
      .from("variants")
      .groupBy("barcode")
      .havingRaw("COUNT(barcode) > 1");

    const allBarcodes = repeatedBarcodes.map((el) => el.barcode);

    const allBarcodeData = await strapi.entityService.findMany(
      "api::variant.variant",
      {
        pagination: {
          pageSize: 25,
        },
        populate: {
          product: {
            fields: [
              "id",
              "sku",
              "name",
              "brand",
              "color",
              "image_url",
              "make",
              "model",
              "type",
              "shopify_product_id",
            ],
          },
        },
        filters: {
          barcode: {
            $in: allBarcodes,
          },
          product: {
            name: {
              $ne: "Deleted Product",
            },
          },
        },
      }
    );

    const groupedData = allBarcodeData.reduce((acc, variant) => {
      const barcode = variant.barcode;
      if (!acc[barcode]) {
        acc[barcode] = [];
      }
      acc[barcode].push(variant);
      return acc;
    }, {});

    ctx.body = groupedData;
  },

  async getDuplicatedSkuVariantData(ctx) {
    const repeatedSku = await strapi.db.connection
      .select("sku")
      .count("sku as count")
      .from("variants")
      .groupBy("sku")
      .havingRaw("COUNT(sku) > 1");

    const allSku = repeatedSku.map((el) => el.sku);

    const allSkuData = await strapi.entityService.findMany(
      "api::variant.variant",
      {
        pagination: {
          pageSize: 25,
        },
        populate: {
          product: {
            fields: [
              "id",
              "sku",
              "name",
              "brand",
              "color",
              "image_url",
              "make",
              "model",
              "type",
              "shopify_product_id",
            ],
          },
        },
        filters: {
          sku: {
            $in: allSku,
          },
          product: {
            name: {
              $ne: "Deleted Product",
            },
          },
        },
      }
    );

    const groupedData = allSkuData.reduce((acc, variant) => {
      const sku = variant.sku;
      if (!acc[sku]) {
        acc[sku] = [];
      }
      acc[sku].push(variant);
      return acc;
    }, {});

    ctx.body = groupedData;
  },

  async createVSQWithVariantUpdation(ctx) {
    const { variantId } = ctx.query;
    const { source, barcode, sku, task } = ctx.request.body;

    try {
      const variantUpdation = await strapi.entityService.update(
        "api::variant.variant",
        variantId,
        {
          data: {
            ...(barcode && {
              barcode: barcode,
            }),
            ...(sku && {
              sku: sku,
            }),
          },
        }
      );

      if (variantUpdation) {
        await strapi.entityService.create(
          "api::variant-sync-queue.variant-sync-queue",
          {
            data: {
              variant: variantId,
              source: source,
              task: task,
              publishedAt: new Date(),
            },
          }
        );
      }
      ctx.body = "Variant updation and VSQ creation successful";
    } catch (error) {
      ctx.body = "Variant updation and VSQ creation failed";
    }
  },

  async getStockBeforeAdjustment(ctx) {
    const countingGroup = await strapi.entityService.findOne(
      "api::counting-group.counting-group",
      ctx.query.id,
      {
        populate: {
          warehouse_destination: {
            fields: ["id"],
          },
          order: {
            fields: ["id"],
          },
          countings: {
            fields: ["id"],
            populate: {
              variant: {
                fields: ["sku"],
              },
            },
          },
        },
      }
    );

    const variants = await strapi.entityService.findMany(
      "api::variant.variant",
      {
        filters: {
          purchase_orders_items: {
            createdAt: {
              $lt: countingGroup.createdAt,
            },
            order: {
              id: {
                $null: true,
              },
            },
            line_item: {
              id: {
                $null: true,
              },
            },
            warehouse_destination: {
              id: {
                $eq: countingGroup.warehouse_destination.id,
              },
            },
          },
          type: {
            $ne: "Custom Product",
          },
        },
        populate: {
          purchase_orders_items: {
            fields: ["*"],
            populate: {
              order: {
                fields: ["id"],
              },
              warehouse_destination: {
                fields: ["id"],
              },
              purchase_order: {
                fields: ["status"],
              },
            },
          },
          product: {
            fields: ["*"],
          },
        },
      }
    );

    let stock = [];
    for (let i = 0; i < variants.length; i++) {
      const variant = variants[i];
      if (
        countingGroup.countings.find((el) => el.variant.sku === variant.sku) ||
        variant.product.name === deletedProductName
      )
        continue;
      let filteredPoItems = [];
      for (let c1 = 0; c1 < variant.purchase_orders_items.length; c1++) {
        const poItem = variant.purchase_orders_items[c1];
        if (
          !poItem.order &&
          poItem.warehouse_destination.id ===
            countingGroup.warehouse_destination.id
        ) {
          filteredPoItems.push(poItem);
        }
      }
      stock.push({ ...variant, purchase_orders_items: filteredPoItems });
    }

    ctx.body = stock;
  },

  async correctStockNotAdjustedWithCountingGroup(ctx) {
    const countingGroupId = ctx.query.id;

    const countingGroup = await strapi.entityService.findOne(
      "api::counting-group.counting-group",
      countingGroupId,
      {
        populate: {
          countings: {
            populate: {
              variant: {
                fields: "*",
                populate: {
                  product: {
                    fields: ["id", "productType"],
                  },
                },
              },
            },
          },
          warehouse_destination: {
            fields: ["id"],
          },
          order: {
            fields: ["id"],
            populate: {
              line_items: {
                fields: ["id"],
              },
            },
          },
        },
      }
    );

    const poItems = await strapi.entityService.findMany(
      "api::purchase-orders-item.purchase-orders-item",
      {
        filters: {
          warehouse_destination: {
            id: {
              $eq: countingGroup.warehouse_destination.id,
            },
          },
          order: {
            id: {
              $null: true,
            },
          },
          line_item: {
            id: {
              $null: true,
            },
          },
        },
        populate: {
          variant: {
            fields: ["*"],
            populate: {
              product: {
                fields: ["*"],
              },
            },
          },
        },
      }
    );

    // const countingGroupOrder = countingGroup.order.id;
    // const countingGroupLineItem = countingGroup.order.line_items[0].id;

    const countingVariantIds = countingGroup.countings.map(
      (el) => el.variant.id
    );

    const poItemsNotInCountings = poItems
      .filter(
        (poItem) =>
          !countingVariantIds.includes(poItem?.variant?.id) &&
          // countingGroup?.productTypes?.includes(
          poItem?.variant?.product?.productType === "Sneakers"
        // )
      )
      .map((el) => ({
        image: el?.variant?.image_url || el?.variant?.product?.image_url,
        price: el?.variant?.price,
        product_id: el?.variant?.product?.id,
        purchasePrice: el?.purchasePrice,
        quantity: 0,
        size: el?.variant?.size,
        sku: el?.variant?.sku,
        title: el?.variant?.product?.name,
        variant_id: el?.variant?.id,
        existingStock: null,
        productType: el?.variant?.product?.productType,
      }));

    // for (let c1 = 0; c1 < poItemsNotInCountings.length; c1++) {
    //   const poItem = poItemsNotInCountings[c1];

    //   const poItemUpdateRes = await strapi.entityService.update(
    //     "api::purchase-orders-item.purchase-orders-item",
    //     poItem.id,
    //     {
    //       data: {
    //         order: countingGroupOrder,
    //         line_item: countingGroupLineItem,
    //       },
    //     }
    //   );
    // }
    ctx.body = poItemsNotInCountings;
    return poItemsNotInCountings;
  },

  async getStock(ctx) {
    const { sku, location, status, isLinkedWithOrderRequired } = ctx.query;

    let initialStatus = status || ["received"];

    if (!sku) {
      ctx.body = [];
      return [];
    } else {
      const variants = await strapi.entityService.findMany(
        "api::variant.variant",
        {
          filters: {
            purchase_orders_items: {
              id: {
                $notNull: true,
              },
            },
            sku: {
              $eq: sku,
            },
          },
          populate: {
            purchase_orders_items: {
              populate: {
                purchase_order: {
                  fields: ["id", "status"],
                  populate: {
                    counting_group: {
                      fields: ["id", "type"],
                      populate: {
                        warehouse_destination: {
                          fields: ["id"],
                        },
                      },
                    },
                  },
                },
                warehouse_destination: {
                  fields: ["name"],
                },
                order: {
                  fields: [
                    "id",
                    "createdAtShopify",
                    "createdAtShopifyWithTime",
                    "createdAt",
                    "shopify_order_id",
                    "shopify_order_number",
                    "location_name",
                  ],
                },
                line_item: {
                  fields: ["*"],
                  populate: {
                    order: {
                      fields: [
                        "id",
                        "createdAtShopify",
                        "shopify_order_id",
                        "shopify_order_number",
                        "location_name",
                        "createdAtShopifyWithTime",
                      ],
                    },
                  },
                },
                stock_moving_histories: {
                  fields: ["id", "createdAt"],
                  populate: {
                    to_warehouse: {
                      fields: ["name"],
                    },
                    from_warehouse: {
                      fields: ["name"],
                    },
                    purchase_orders_item: {
                      fields: ["id"],
                      populate: {
                        purchase_order: {
                          fields: ["id", "status"],
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        }
      );

      let stock = [];
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        console.log("variant", variant.sku);
        for (let c1 = 0; c1 < variant.purchase_orders_items.length; c1++) {
          const poItem = variant.purchase_orders_items[c1];
          if (
            poItem?.purchase_order &&
            initialStatus?.includes(poItem.purchase_order.status) &&
            (isLinkedWithOrderRequired || (!poItem.order && !poItem.line_item))
          ) {
            if (location) {
              if (location === poItem.warehouse_destination.name) {
                stock.push(poItem);
              }
            } else {
              stock.push(poItem);
            }
          }
        }
      }

      ctx.body = stock;
      return stock;
    }
  },

  async runMigration(ctx) {
    const migrationType = ctx.query.type;
    switch (migrationType) {
      case "FIX_DUPLICATE_PRODUCT_ISSUE":
        console.log("Migration started");
        const populations = {
          countings: {
            fields: ["id"],
          },
          purchase_orders_items: {
            fields: ["id"],
          },
          line_items: {
            fields: ["id"],
          },
          product: {
            fields: ["id", "name"],
          },
        };

        const deletedProductVariants = await strapi.entityService.findMany(
          "api::variant.variant",
          {
            filters: {
              purchase_orders_items: {
                $notNull: true,
              },
              product: {
                name: {
                  $eq: "Deleted Product",
                },
              },
            },
            populate: {
              ...populations,
            },
          }
        );

        let deletedVariants = [];
        let restoreableVariant = {};
        let variantsToBeRemoved = {};
        for (let i = 0; i < deletedProductVariants.length; i++) {
          const deletedProductVariant = deletedProductVariants[i];
          const shopifyVariantId =
            deletedProductVariant?.shopify_variant_id?.split("/");
          const variantId = shopifyVariantId[shopifyVariantId.length - 1];
          console.log("In deletedProductVariants loop", i);
          const duplicateProducts = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              filters: {
                product: {
                  name: {
                    $ne: "Deleted Product",
                  },
                },
                shopify_variant_id: {
                  $containsi: variantId,
                },
              },
              populate: {
                ...populations,
              },
              sort: ["createdAt:asc"],
            }
          );

          if (duplicateProducts.length > 0) {
            console.log(
              " duplicate variants found ",
              new Date(deletedProductVariant.createdAt),
              new Date(duplicateProducts[0].createdAt)
            );
            if (
              new Date(deletedProductVariant.createdAt) <
              new Date(duplicateProducts[0].createdAt)
            ) {
              console.log(" deletedProductVariant is older one ");
              restoreableVariant = deletedProductVariant;
              variantsToBeRemoved = duplicateProducts[0];
            } else if (
              new Date(deletedProductVariant.createdAt) >
              new Date(duplicateProducts[0].createdAt)
            ) {
              console.log(" duplicateProducts is older one ");
              restoreableVariant = duplicateProducts[0];
              variantsToBeRemoved = deletedProductVariant;
            }

            if (variantsToBeRemoved) {
              console.log(" variantsToBeRemoved found ");

              variantsToBeRemoved.product.name !== deletedProductName &&
                (await strapi.entityService.update(
                  "api::variant.variant",
                  restoreableVariant.id,
                  {
                    data: {
                      product: variantsToBeRemoved.product.id,
                    },
                  }
                ));
              console.log(" restoreableVariant updated ");

              for (
                let i = 0;
                i < variantsToBeRemoved.purchase_orders_items.length;
                i++
              ) {
                console.log(
                  " purchase_orders_items found ",
                  restoreableVariant.id
                );
                const poItem = variantsToBeRemoved.purchase_orders_items[i];
                await strapi.entityService.update(
                  "api::purchase-orders-item.purchase-orders-item",
                  poItem.id,
                  {
                    data: {
                      variant: restoreableVariant.id,
                    },
                  }
                );
              }
              for (let i = 0; i < variantsToBeRemoved.countings.length; i++) {
                console.log(" countings found ");
                const counting = variantsToBeRemoved.countings[i];
                await strapi.entityService.update(
                  "api::counting.counting",
                  counting.id,
                  {
                    data: {
                      variant: restoreableVariant.id,
                    },
                  }
                );
              }
              for (let i = 0; i < variantsToBeRemoved.line_items.length; i++) {
                const lineItem = variantsToBeRemoved.line_items[i];
                await strapi.entityService.update(
                  "api::line-item.line-item",
                  lineItem.id,
                  {
                    data: {
                      variant: restoreableVariant.id,
                    },
                  }
                );
              }

              await strapi.entityService.delete(
                "api::variant.variant",
                variantsToBeRemoved.id
              );
              console.log(
                " variantsToBeRemoved deleted ",
                variantsToBeRemoved.id
              );
              deletedVariants.push(variantsToBeRemoved.id);
            }
          }

          console.log("loop completed");
        }

        console.log("function completed");
        ctx.body = deletedVariants;
        break;

      case "MIGRATION_TO_FIX_SHOPIFY_VARIANT_ID":
        const variants = await strapi.entityService.findMany(
          "api::variant.variant",
          {
            filters: {
              shopify_variant_id: {
                $containsi:
                  "gid://shopify/ProductVariant/gid://shopify/ProductVariant/",
              },
            },
          }
        );

        let uniqueProducts = [];
        for (let i = 0; i < variants.length; i++) {
          const variant = variants[i];
          const shopifyVariantId = variant.shopify_variant_id.split("/");
          const variantId = shopifyVariantId[shopifyVariantId.length - 1];
          try {
            const variantRes = await strapi.entityService.update(
              "api::variant.variant",
              variant.id,
              {
                data: {
                  shopify_variant_id: `gid://shopify/ProductVariant/${variantId}`,
                },
              }
            );
          } catch (error) {
            uniqueProducts.push(variant);
          }
          continue;
        }

        ctx.body = uniqueProducts;
        break;

      case "ADD_NAME_AND_IMAGE_OF_PRODUCT_IN_VARIANTS":
        const strapiVariants = await strapi.entityService.findMany(
          "api::variant.variant",
          {
            populate: {
              product: {
                fields: ["name", "image_url", "shopify_product_id"],
              },
              purchase_orders_items: {
                populate: {
                  line_item: {
                    fields: "*",
                  },
                },
              },
            },
          }
        );

        for (let i = 0; i < strapiVariants.length; i++) {
          const variant = strapiVariants[i];
          if (variant.product.name !== "Deleted Product") {
            const variantUpdateRes = await strapi.entityService.update(
              "api::variant.variant",
              variant.id,
              {
                data: {
                  shopify_product_id: variant.product?.shopify_product_id,
                  name: variant.product?.name,
                  image_url: variant.product?.image_url,
                },
              }
            );
          } else {
            const variantUpdateRes = await strapi.entityService.update(
              "api::variant.variant",
              variant.id,
              {
                data: {
                  name: variant.purchase_orders_items?.[0]?.line_item?.name,
                  image_url:
                    variant.purchase_orders_items?.[0]?.line_item?.image_url,
                },
              }
            );
          }
        }

        ctx.body = strapiVariants;
        break;

      case "MIGRATION_TO_DELETE_DUPLICATE_VARIANTS_WHERE_SKU_WITH_SIZE_IS_SAME_AND_BARCODE_IS_SAME":
        // sku is same
        // barcode is same and could be null
        // shopify variant id is null in duplicated and exist in actual
        // shopify product id is null only in 1 and other have same
        // size is same
        // Some are linked with same products and some are not
        // where duplicate variant is linked to actual product and actual variant is linked to duplicate variant just one case fixed it
        const dupplicateSkuWithCount = await strapi.db.connection
          .select("sku")
          .count("sku as count")
          .from("variants")
          .groupBy("sku")
          .havingRaw("COUNT(sku) > 1");

        let dupplicate = [];
        console.log(dupplicateSkuWithCount.length);
        for (let i = 0; i < dupplicateSkuWithCount.length; i++) {
          console.log(i);
          const { sku } = dupplicateSkuWithCount[i];
          const duplicateVariantsRes = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              filters: {
                sku: {
                  $eq: sku,
                },
              },
              populate: {
                purchase_orders_items: {
                  fields: ["id"],
                },
                product: {
                  fields: ["id"],
                },
                line_items: {
                  fields: ["id"],
                },
                countings: {
                  fields: ["id"],
                },
              },
            }
          );

          const variantsWithSameProducts = duplicateVariantsRes.every(
            (el) =>
              el.sku === `${el.sku.split(":")[0]}:${el.size}` &&
              el.barcode === duplicateVariantsRes[0].barcode
          );

          if (variantsWithSameProducts && duplicateVariantsRes.length === 2) {
            const duplicateVariant = duplicateVariantsRes.find(
              (el) => !el.shopify_variant_id
            );

            const actualVariant = duplicateVariantsRes.find(
              (el) => el.shopify_variant_id
            );

            if (
              duplicateVariant &&
              duplicateVariant.id &&
              actualVariant &&
              actualVariant.id
            ) {
              dupplicate.push({
                duplicate: duplicateVariant,
                actual: actualVariant,
              });
              console.log(sku);
              await handleShiftCountingsAndLineItems(
                duplicateVariant.countings,
                duplicateVariant.line_items,
                duplicateVariant.purchase_orders_items,
                actualVariant.id
              );

              const deleteVariantRes = await strapi.entityService.delete(
                "api::variant.variant",
                duplicateVariant.id
              );
            }
          }
        }

        ctx.body = dupplicate;
        break;

      case "MIGRATION_TO_DELETE_DUPLICATE_VARIANTS_WHERE_PRODUCT_IS_SAME_AND_SKU_WITH_SIZE_IS_SAME":
        // sku is same
        // barcode is mostly null and just exist in some -- duplicates
        // barcode exist mostly and just null in some -- null
        // shopify product id is null in 17 in total and 6 in duplicates
        // product is same
        // size is same
        // Just 3 cases where variant is linked to deleted product but duplicate and actual both are linked to deleted
        const duplicateSKU = await strapi.db.connection
          .select("sku")
          .count("sku as count")
          .from("variants")
          .groupBy("sku")
          .havingRaw("COUNT(sku) > 1");

        let dupplicatesVariants = [];
        console.log(duplicateSKU.length);
        for (let i = 0; i < duplicateSKU.length; i++) {
          console.log(i);
          const { sku } = duplicateSKU[i];
          const duplicateVariantsRes = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              filters: {
                sku: {
                  $eq: sku,
                },
              },
              populate: {
                purchase_orders_items: {
                  fields: ["id"],
                },
                product: {
                  fields: ["id"],
                },
                line_items: {
                  fields: ["id"],
                },
                countings: {
                  fields: ["id"],
                },
              },
            }
          );

          const variantsWithSameProducts = duplicateVariantsRes.every(
            (el) =>
              el.product.id === duplicateVariantsRes[0].product.id &&
              el.sku === `${el.sku.split(":")[0]}:${el.size}`
          );

          if (variantsWithSameProducts && duplicateVariantsRes.length === 2) {
            const duplicateVariant = duplicateVariantsRes.find(
              (el) => !el.shopify_variant_id
            );

            const actualVariant = duplicateVariantsRes.find(
              (el) => el.shopify_variant_id
            );

            if (
              duplicateVariant &&
              duplicateVariant.id &&
              actualVariant &&
              actualVariant.id
            ) {
              dupplicatesVariants.push({
                duplicate: duplicateVariant,
                actual: actualVariant,
              });
              console.log(sku);
              await handleShiftCountingsAndLineItems(
                duplicateVariant.countings,
                duplicateVariant.line_items,
                duplicateVariant.purchase_orders_items,
                actualVariant.id
              );

              const deleteVariantRes = await strapi.entityService.delete(
                "api::variant.variant",
                duplicateVariant.id
              );
            }
          }
        }

        ctx.body = dupplicatesVariants;
        break;

      case "MIGRATION_TO_DELETE_DUPLICATE_VARIANTS_WHERE_SKU_WITH_SIZE_IS_SAME":
        // sku is same
        // size is same
        const duplicateSkus = await strapi.db.connection
          .select("sku")
          .count("sku as count")
          .from("variants")
          .groupBy("sku")
          .havingRaw("COUNT(sku) > 1");

        let dupplicatedVariants = [];
        console.log(duplicateSkus.length);
        for (let i = 0; i < duplicateSkus.length; i++) {
          console.log(i);
          const { sku } = duplicateSkus[i];
          const duplicateVariantsRes = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              filters: {
                sku: {
                  $eq: sku,
                },
              },
              populate: {
                purchase_orders_items: {
                  fields: ["id"],
                },
                product: {
                  fields: ["id"],
                },
                line_items: {
                  fields: ["id"],
                },
                countings: {
                  fields: ["id"],
                },
              },
            }
          );

          const variantsWithSameProducts = duplicateVariantsRes.every(
            (el) => el.sku === `${el.sku.split(":")[0]}:${el.size}`
          );

          if (variantsWithSameProducts && duplicateVariantsRes.length === 2) {
            const duplicateVariant = duplicateVariantsRes.find(
              (el) => !el.shopify_variant_id
            );

            const actualVariant = duplicateVariantsRes.find(
              (el) => el.shopify_variant_id
            );

            if (
              duplicateVariant &&
              duplicateVariant.id &&
              actualVariant &&
              actualVariant.id
            ) {
              dupplicatedVariants.push({
                duplicate: duplicateVariant,
                actual: actualVariant,
              });
              console.log(sku);
              await handleShiftCountingsAndLineItems(
                duplicateVariant.countings,
                duplicateVariant.line_items,
                duplicateVariant.purchase_orders_items,
                actualVariant.id
              );

              const deleteVariantRes = await strapi.entityService.delete(
                "api::variant.variant",
                duplicateVariant.id
              );
            }
          }
        }

        ctx.body = dupplicatedVariants;

      case "MIGRATION_TO_ADD_IDs_IN_WAREHOUSE":
        const { data: locationRes } = await strapi
          .controller("api::shopify-config.shopify-config")
          .getShopifyShopLocations();

        const strapiWarehouses = await strapi.entityService.findMany(
          "api::warehouse-destination.warehouse-destination"
        );

        for (let i = 0; i < strapiWarehouses.length; i++) {
          const warehouse = strapiWarehouses[i];
          const locationFound = locationRes.locations.edges.find(
            (el) => el.node.name === warehouse.name
          )?.node?.id;

          if (locationFound) {
            const strapiWarehouseRes = await strapi.entityService.update(
              "api::warehouse-destination.warehouse-destination",
              warehouse.id,
              {
                data: {
                  shopify_warehouse_id: locationFound,
                },
              }
            );
          }
        }

        ctx.body = locationRes.locations;
        break;

      case "TEST_ADJUST_STOCK_OVER_SHOPIFY":
        const data = await adjustStockOverShopify({
          query: {
            sku: "401312-01:37.5",
            location: "Hoofddorp",
          },
        });

        ctx.body = data;
        break;

      case "MIGRATION_TO_CHECK_DUPLICATE_COUNTINGS":
        const countings = await strapi.entityService.findMany(
          "api::counting.counting",
          {
            filters: {
              counting_group: {
                id: {
                  $eq: 636,
                },
              },
            },
            populate: {
              variant: {
                fields: ["*"],
              },
            },
          }
        );

        let newCountingArray = [];
        for (let i = 0; i < countings.length; i++) {
          const counting = countings[i];
          const filteredCounting = countings.filter(
            (el) => el.variant.sku === counting.variant.sku
          );
          console.log(i);

          if (filteredCounting.length > 1) {
            newCountingArray.push({
              countings: filteredCounting.sort((a, b) => b.id - a.id),
              count: filteredCounting.length,
            });
            for (
              let c1 = 0;
              c1 < filteredCounting.sort((a, b) => b.id - a.id).length;
              c1++
            ) {
              const filteredCount = filteredCounting.sort(
                (a, b) => b.id - a.id
              )[c1];
              if (c1 === 0) continue;
              console.log(c1, filteredCount.id, filteredCounting.length);
              try {
                const deleteCountingRes = await strapi.entityService.delete(
                  "api::counting.counting",
                  filteredCount.id
                );
              } catch (error) {
                console.log(error);
              }
            }
          }
        }

        ctx.body = newCountingArray.filter((el) => el.count > 1);
        break;

      case "MIGRATION_TO_TEST_STOCK_SYNCING":
        const stock = await this.getStock({
          query: {
            location: "Haarlem",
          },
        });
        console.log(stock[0]);
        if (stock.length > 0) {
          const adjustStockOverShopifyRes = await adjustStockOverShopify({
            query: {
              sku: stock[0].sku,
              location: stock[0].warehouse_destination.name,
            },
          });
        }

        ctx.body = stock;
        break;

      case "STOCK_LINKED_TO_DELETED_PRODUCT":
        const poItems = await strapi.entityService.findMany(
          "api::purchase-orders-item.purchase-orders-item",
          {
            filters: {
              warehouse_destination: {
                id: {
                  $eq: 955,
                },
              },
              order: {
                id: {
                  $null: true,
                },
              },
              line_item: {
                id: {
                  $null: true,
                },
              },
            },
            populate: {
              variant: {
                fields: ["*"],
                populate: {
                  product: {
                    fields: ["*"],
                  },
                },
              },
            },
          }
        );

        for (let i = 0; i < poItems.length; i++) {
          const poItem = poItems[i];
          if (poItem?.variant?.product?.name === "Deleted Product") {
            console.log(poItem?.variant?.sku, poItem?.sku, poItem);
            const variantFound = await strapi.entityService.findMany(
              "api::variant.variant",
              {
                filters: {
                  sku: {
                    $eq: poItem?.variant?.sku,
                  },
                  product: {
                    name: {
                      $ne: "Deleted Product",
                    },
                  },
                },
                populate: {
                  product: {
                    fields: ["name"],
                  },
                },
              }
            );
            console.log(variantFound);
            if (variantFound.length > 0) {
              const poItemsUpdate = await strapi.entityService.update(
                "api::purchase-orders-item.purchase-orders-item",
                poItem.id,
                {
                  data: {
                    variant: variantFound[0].id,
                  },
                }
              );
            }
          }
        }

        break;

      case "POITEMS_WITH_NO_VARIANTS":
        const pOItems = await strapi.entityService.findMany(
          "api::purchase-orders-item.purchase-orders-item",
          {
            filters: {
              variant: {
                id: {
                  $null: true,
                },
              },
            },
            populate: {
              variant: true,
              order:{
                fields: ["id", "type"],
              }
            },
          }
        );

        for (let i = 0; i < pOItems.length; i++) {
          const poItem = pOItems[i];
          console.log(i);
          const variant = await strapi.entityService.findMany(
            "api::variant.variant",
            {
              filters: {
                sku: {
                  $eq: poItem.sku,
                },
                product: {
                  name: {
                    $notContainsi: "deleted",
                  },
                },
              },
              populate: {
                product: {
                  fields: ["name"],
                },
              },
            }
          );
          if (variant?.length > 0) {
            console.log("variant found for SKU:", poItem.sku);
            continue;
          }else {
            console.log("No variant found for SKU:", poItem.sku);
          }

          // if (variant?.length === 1) {
          //   const poItemsUpdateRes = await strapi.entityService.update(
          //     "api::purchase-orders-item.purchase-orders-item",
          //     poItem.id,
          //     {
          //       data: {
          //         variant: variant[0].id,
          //       },
          //     }
          //   );
          //   console.log("poItemsUpdateRes", poItemsUpdateRes);
          // } else if (variant?.length > 1) {
          //   console.log(variant);
          // }
        }
        console.log(pOItems.length);
        ctx.body = pOItems;
        break;

      case "REMOVE_PRODUCTS_IN_ASE_PRODUCTS_REMOVED_FROM_SHOPIFY":
        const products = await strapi.entityService.findMany(
          "api::product.product",
          {
            filters: {
              type: {
                $eq: "Deleted From Shopify",
              },
            },
            populate: {
              variants: {
                fields: "*",
                populate: {
                  purchase_orders_items: {
                    fields: "*",
                    populate: {
                      order: {
                        fields: "*",
                      },
                      line_item: {
                        fields: "*",
                      },
                    },
                  },
                },
              },
            },
          }
        );
        console.log(products.length);
        let productsToBeDeleted = [];
        for (let i = 0; i < products.length; i++) {
          console.log(i);
          const product = products[i];
          productsToBeDeleted.push(product);
          const productDeleteRes = await strapi.entityService.delete(
            "api::product.product",
            product.id
          );
          for (let c1 = 0; c1 < product.variants.length; c1++) {
            const variant = product.variants[c1];
            const variantDeleteRes = await strapi.entityService.delete(
              "api::variant.variant",
              variant.id
            );
            for (let b1 = 0; b1 < variant.purchase_orders_items.length; b1++) {
              const poItem = variant.purchase_orders_items[b1];
              if (!poItem.order) {
                console.log(variant);
                const poItemDeleteRes = await strapi.entityService.delete(
                  "api::purchase-orders-item.purchase-orders-item",
                  poItem.id
                );
              }
            }
          }
        }

        console.log(products.length);

        ctx.body = products;
        break;

      case "EQUALIZE_SKUS":
        const strapivariants = await strapi.entityService.findMany(
          "api::variant.variant",
          {
            filters: {
              purchase_orders_items: {
                id: {
                  $notNull: true,
                },
              },
            },
            populate: {
              purchase_orders_items: {
                fields: "*",
              },
            },
          }
        );
        console.log(strapivariants.length);
        let poITemsUpdated = [];
        for (let i = 0; i < strapivariants.length; i++) {
          const variant = strapivariants[i];
          console.log(i);
          if (!variant.sku) continue;
          for (let c1 = 0; c1 < variant.purchase_orders_items.length; c1++) {
            const poItem = variant.purchase_orders_items[c1];
            if (variant.sku !== poItem.sku) {
              const poItemUpdateRes = await strapi.entityService.update(
                "api::purchase-orders-item.purchase-orders-item",
                poItem.id,
                {
                  data: {
                    sku: variant.sku,
                  },
                }
              );
              poITemsUpdated.push(poItemUpdateRes);
            }
          }
        }
        ctx.body = poITemsUpdated;
        break;

      case "GET_Products":
        const skus = [
          "IG1596",
          "DQ4909-100",
          "GX9232",
          "DD1391-103",
          "DZ5485-401",
          "CT8532-001",
          "DD1503-801",
          "1122553-CHE",
          "FQ7928-001",
          "U9060NRJ",
          "DD1503-300",
          "BQ4567-001",
          "DD8959-100",
          "398996-08",
          "FQ8138-001",
          "U2002RBL",
          "DH6927-111",
          "DN3707-160",
          "DQ8426-402",
          "MM1-AW23-29",
          "DZ5485-106",
          "CZ0790-110",
          "MR530CK",
          "DH6927-140",
          "1201A789-103",
          "DH6927-161",
          "1204A163-101",
          "HJ0178-600",
        ];
        let productsList = [];
        for (let i = 0; i < skus.length; i++) {
          const sku = skus[i];
          const product = await strapi.entityService.findMany(
            "api::product.product",
            {
              filters: {
                sku: {
                  $eq: sku,
                },
              },
              limit: 1,
            }
          );
          productsList.push(...product);
        }

        ctx.body = productsList;
        break;

      case "FINd_PRODUCTS_IN_ASE_REMOVED_FROM_SHOPIFY":
        const productsFinding = await strapi.entityService.findMany(
          "api::product.product",
          {
            filters: {
              shopify_product_id: {
                $notNull: true,
              },
              type: {
                $ne: "Deleted From Shopify",
              },
            },
          }
        );

        console.log(productsFinding.length);
        // let productsToBeDeleted = [];
        for (let i = 0; i < productsFinding.length; i++) {
          const product = productsFinding[i];
          console.log(i);
          const { data: shopifyProductData } = await strapi
            .controller("api::shopify-config.shopify-config")
            .getShopifySingleProduct({
              request: {
                body: {
                  id: product.shopify_product_id,
                },
              },
            });

          if (!shopifyProductData.product) {
            const productUpdateRes = await strapi.entityService.update(
              "api::product.product",
              product.id,
              {
                data: {
                  type: "Deleted From Shopify",
                },
              }
            );
          }

          // console.log(shopifyProductData);
        }

        console.log(productsFinding.length);

        ctx.body = productsFinding;
        break;

      case "FIX_POITEMS_WITH_NO_PURCHASE_ORDER":
        const poItemsWithoutPurchaseOrder = await strapi.entityService.findMany(
          "api::purchase-orders-item.purchase-orders-item",
          {
            filters: {
              purchase_order: {
                id: {
                  $null: true,
                },
              },
            },
          }
        );

        for (const poItem of poItemsWithoutPurchaseOrder) {
          const updatedPoItem = await strapi.entityService.update(
            "api::purchase-orders-item.purchase-orders-item",
            poItem.id,
            {
              data: {
                purchase_order: {
                  id: 10759,
                },
              },
            }
          );
          console.log(
            `Updated PO Item ID: ${poItem.id} with Purchase Order ID: 10759`
          );
        }

        ctx.body = { message: "Fixed PO items without purchase order" };
        break;
    }
  },
}));
