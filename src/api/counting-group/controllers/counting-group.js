// @ts-nocheck
"use strict";

/**
 * counting-group controller
 */

const { createCoreController } = require("@strapi/strapi").factories;
const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");
const { Mutex } = require("async-mutex");

const mutex = new Mutex();

module.exports = createCoreController(
  "api::counting-group.counting-group",
  ({ strapi }) => ({
    async getWarehouseStock(ctx) {
      const warehouseData = await strapi.entityService.findOne(
        "api::warehouse-destination.warehouse-destination",
        // @ts-ignore
        ctx.query.warehouse,
        {
          populate: {
            purchase_orders_items: {
              populate: {
                variant: {
                  fields: ["id", "price", "size", "sku"],
                  populate: {
                    product: {
                      fields: ["id", "image_url", "productType"],
                    },
                  },
                },
              },
            },
          },
        }
      );
      let warehouseStock = warehouseData.purchase_orders_items;
      const skuMap = new Map();

      warehouseStock.forEach((product) => {
        const { sku } = product;
        if (skuMap.has(sku)) {
          skuMap.set(sku, skuMap.get(sku) + 1);
        } else {
          skuMap.set(sku, 1);
        }
      });
      const result = Array.from(skuMap.entries()).map(([sku, quantity]) => ({
        sku,
        quantity,
      }));

      let newResult = [];
      for (let i = 0; i < result.length; i++) {
        const element = result[i];
        newResult.push(warehouseStock.find((el) => el.sku === element.sku));
      }

      const newProductData = newResult.map((el) => ({
        image: el?.variant?.product?.image_url,
        price: el?.variant?.price,
        product_id: el?.variant?.product?.id,
        purchasePrice: el?.purchasePrice,
        quantity: 0,
        size: el?.variant?.size,
        sku: el?.sku,
        title: el?.name,
        variant_id: el?.variant?.id,
        existingStock: 0,
        productType: el?.variant?.product?.productType,
      }));

      ctx.body = newProductData;
      return newProductData;
    },

    async singleCountingGroupData(ctx) {
      const countingGroupId = ctx.query.id;
      let productsToBeShown = [];

      if (ctx.query.source === "adjustStock") {
        const stockNotAdjustedInCountingGroup = await strapi
          .controller("api::variant.variant")
          .correctStockNotAdjustedWithCountingGroup({
            query: {
              id: countingGroupId,
            },
          });
        productsToBeShown.push(...stockNotAdjustedInCountingGroup);
      }

      const countingGroup = await strapi.entityService.findOne(
        "api::counting-group.counting-group",
        // @ts-ignore
        countingGroupId,
        {
          populate: ctx.query.populate,
        }
      );
      // @ts-ignore
      const countingGroupData = countingGroup?.countings?.map((el) => ({
        title: el?.variant?.product?.name,
        product_id: el?.variant?.product?.id,
        image: el?.variant?.product?.image_url,
        size: el?.variant?.size,
        sku: el?.variant?.sku,
        price: el?.variant?.price,
        variant_id: el?.variant?.id,
        quantity: +el?.scannedProducts,
        purchasePrice: 0,
        createdAt: el.createdAt,
        existingStock: 0,
        barcode: el?.variant?.barcode,
        countingId: el.id,
        productType: el?.variant?.product?.productType,
      }));

      const stock = await strapi.entityService.findMany(
        "api::purchase-orders-item.purchase-orders-item",
        {
          filters: {
            warehouse_destination: {
              id: {
                // @ts-ignore
                $eq: ctx.query.warehouse,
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
            purchase_order: {
              status: {
                $eq: "received",
              },
            },
          },
        }
      );

      if (countingGroupData && stock) {
        for (let i = 0; i < countingGroupData.length; i++) {
          const el = countingGroupData[i];
          const existingStock = stock.filter(
            (item) => el.sku === item.sku
          ).length;
          el.existingStock = existingStock || 0;
          continue;
        }
      }

      let newCountingGroupData = [];
      if (countingGroupData) {
        const newProduct = countingGroupData.sort((a, b) => {
          return b.createdAt - a.createdAt;
        });

        if (newProduct) {
          const newProductData =
            productsToBeShown.length > 0
              ? ctx.query.source === "adjustStock"
                ? [...productsToBeShown, ...newProduct]
                : productsToBeShown
              : newProduct;
          for (let i = 0; i < newProductData.length; i++) {
            const product = newProductData[i];
            product.quantity =
              newProduct.find((el) => el.sku === product.sku)?.quantity ||
              product.quantity;
            const existingStock =
              newProduct.find((el) => el.sku === product.sku)?.existingStock ||
              stock.filter((item) => product.sku === item.sku).length;

            product.existingStock = existingStock || 0;
          }
          newCountingGroupData = newProductData;
        }
      }

      let countingData = [];
      for (let i = 0; i < newCountingGroupData.length; i++) {
        const el = newCountingGroupData[i];
        const countingFind = countingData.find(
          (counting) => counting.variant_id === el.variant_id
        );
        if (!countingFind && el.variant_id) {
          countingData.push(el);
        } else if (countingFind && el.variant_id) {
          countingData = countingData.map((counting) => ({
            ...counting,
            quantity:
              counting.variant_id === el.variant_id
                ? countingFind.quantity + el.quantity
                : counting.quantity,
          }));
        } else if (!el.variant_id && el?.countingId) {
          const res = await strapi.entityService.delete(
            "api::counting.counting",
            el.countingId
          );
        }
      }

      ctx.body = {
        purchaseOrderId: countingGroup?.purchase_order,
        countingData,
      };
      return countingData;
    },

    async handleAdjustStock(ctx) {
      const { countingGroupData, POres, orderRes, lineItemRes, id, warehouse } =
        ctx.request.body;
      const warehouseData = await strapi.entityService.findOne(
        "api::warehouse-destination.warehouse-destination",
        warehouse
      );
      for (let i = 0; i < countingGroupData.length; i++) {
        const el = countingGroupData[i];
        const existingStock = el.existingStock || 0;
        const newIndex = i + 1;
        console.log("countingGroup", i);
        if (newIndex % 10 === 0 || newIndex === countingGroupData.length) {
          const countingGroupRes = await strapi.entityService.update(
            "api::counting-group.counting-group",
            id,
            {
              data: {
                adjustedStock: `${newIndex}/${countingGroupData.length}`,
              },
            }
          );
        }
        if (el.quantity > existingStock) {
          const extraQuantity = el.quantity - existingStock;
          const purchaseOrderItem = {
            sku: el.sku,
            name: el.title,
            purchasePrice: el.purchasePrice || 0,
            purchase_order: String(POres?.id),
            payment_type: "VAT",
            order: null,
            variant: el.variant_id,
            warehouse_destination: warehouse,
            extraQuantity: extraQuantity,
            existingStock: existingStock,
            line_item: null,
            salePrice: el.salePrice || 0,
            publishedAt: new Date(),
          };

          for (let i = 0; i < extraQuantity; i++) {
            strapi.entityService.create(
              "api::purchase-orders-item.purchase-orders-item",
              {
                // @ts-ignore
                data: purchaseOrderItem,
              }
            );
          }
        } else if (el.quantity < existingStock) {
          const lessQuantity = existingStock - el.quantity;

          const POItemRes = await strapi.entityService.findMany(
            "api::purchase-orders-item.purchase-orders-item",
            {
              filters: {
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
                sku: {
                  $eq: el.sku,
                },
                warehouse_destination: {
                  id: {
                    // @ts-ignore
                    $eq: warehouse,
                  },
                },
              },
              limit: lessQuantity,
              fields: ["id"],
            }
          );

          for (let i = 0; i < POItemRes.length; i++) {
            const poItem = POItemRes[i];
            const poItemUpdateRes = strapi.entityService.update(
              "api::purchase-orders-item.purchase-orders-item",
              poItem.id,
              {
                data: {
                  order: orderRes.id,
                  line_item: lineItemRes.id,
                  linkedAt: String(new Date()),
                  source: "Counting Group",
                  linkedReason: "Stock Adjustment from counting group",
                },
              }
            );
          }
        }
      }

      const countingGroupRes = await strapi.entityService.update(
        "api::counting-group.counting-group",
        // @ts-ignore
        id,
        {
          data: {
            warehouse_destination: warehouse,
            status: "completed",
          },
        }
      );
    },

    async adjustStock(ctx) {
      const shop = ctx.query.shop;
      // @ts-ignore
      const countingGroupData = await this.singleCountingGroupData({
        ...ctx,
        query: {
          ...ctx.query,
          source: "adjustStock",
        },
      });
      const countingGroup = await strapi.entityService.findOne(
        "api::counting-group.counting-group",
        // @ts-ignore
        ctx.query.id,
        {
          populate: {
            purchase_order: {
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

      let POres = countingGroup.purchase_order;
      let orderRes = countingGroup.order;
      let lineItemRes = countingGroup?.order?.line_items?.[0];

      if (!countingGroup.purchase_order) {
        POres = await strapi.entityService.create(
          "api::purchase-order.purchase-order",
          {
            data: {
              currency: "euro",
              // @ts-ignore
              warehouse_destination: ctx.query.warehouse,
              status: "received",
              // @ts-ignore
              counting_group: ctx.query.id,
              publishedAt: new Date(),
            },
          }
        );
      }
      if (!countingGroup.order) {
        orderRes = await strapi.entityService.create("api::order.order", {
          data: {
            shopify_order_id: `00000-${countingGroup.id}`,
            shopify_order_number: `0000-${countingGroup.id}`,
            financial_status: "Dumy",
            fulfilment_status: "Dumy",
            total_price: "0000",
            createdAtShopify: String(new Date()),
            type: "Dumy",
            // @ts-ignore
            counting_group: String(countingGroup.id),
            shop: shop,
            publishedAt: new Date(),
          },
        });
        lineItemRes = await strapi.entityService.create(
          "api::line-item.line-item",
          {
            data: {
              order: orderRes.id,
              publishedAt: new Date(),
            },
          }
        );
      }
      const res = this.handleAdjustStock({
        request: {
          body: {
            countingGroupData,
            POres,
            orderRes,
            lineItemRes,
            id: ctx.query.id,
            warehouse: ctx.query.warehouse,
          },
        },
      });
      ctx.body = countingGroupData;
    },

    async createCountingGroupAlongWithCountings(ctx) {
      const countingGroup = await strapi.entityService.create(
        "api::counting-group.counting-group",
        {
          data: {
            warehouse_destination: ctx.query.warehouse,
            status: "in-progress",
            type: ctx.query.type,
            publishedAt: new Date(),
            productTypes: ctx.query.productTypes,
          },
        }
      );

      const warehouseStock = await this.getWarehouseStock(ctx);

      if (warehouseStock.length > 0 && ctx.query.type === "whole") {
        const promises = warehouseStock.map(async (stock, i) => {
          if (stock.variant_id) {
            const countingData = {
              variant: stock.variant_id,
              scannedProducts: 0,
              existingStock: 0,
              counting_group: countingGroup.id,
              publishedAt: new Date(),
            };

            return strapi.entityService.create("api::counting.counting", {
              data: countingData,
            });
          }
        });

        const countingResults = await Promise.all(promises);
      }

      ctx.body = countingGroup;
    },

    async downloadToExcel(ctx) {
      const countingGroupData = await this.singleCountingGroupData(ctx);

      const formattedData = countingGroupData.map((item) => ({
        Image: item.image,
        Name: item.title,
        Product_Type: item.productType,
        Sku: item.sku,
        Purchase_Price: item.purchasePrice,
        Stock: `${item.quantity}/${item.existingStock}`,
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(formattedData);
      XLSX.utils.book_append_sheet(wb, ws, "CountingGroupData");

      const filePath = path.join(__dirname, "countingGroupData.xlsx");

      XLSX.writeFile(wb, filePath);

      ctx.set(
        "Content-Disposition",
        "attachment; filename=countingGroupData.xlsx"
      );
      ctx.set(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );

      ctx.body = fs.createReadStream(filePath);

      ctx.res.on("finish", () => {
        fs.unlink(filePath, (err) => {
          if (err) {
            console.error("Error deleting file:", err);
          }
        });
      });
    },

    async unKnownProductTypeToExcel(ctx) {
      const countingGroupData = await this.singleCountingGroupData(ctx);

      const filteredData = countingGroupData.filter((el) => !el.productType);

      const formattedData = [];

      filteredData.forEach((el) => {
        for (let c1 = 0; c1 < el.quantity; c1++) {
          formattedData.push({
            Image: el.image,
            Name: el.title,
            Product_Type: el.productType,
            Sku: el.sku,
            Purchase_Price: el.purchasePrice,
            Barcode: el.barcode,
            Stock: `${el.quantity}/${el.existingStock}`,
          });
        }
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(formattedData);
      XLSX.utils.book_append_sheet(wb, ws, "UnknownCountingGroupData");

      const filePath = path.join(__dirname, "unknownCountingGroupData.xlsx");

      XLSX.writeFile(wb, filePath);

      ctx.set(
        "Content-Disposition",
        "attachment; filename=unknownCountingGroupData.xlsx"
      );
      ctx.set(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );

      ctx.body = fs.createReadStream(filePath);

      ctx.res.on("finish", () => {
        fs.unlink(filePath, (err) => {
          if (err) {
            console.error("Error deleting file:", err);
          }
        });
      });
    },

    async createAndUpdateCountings(ctx) {
      return mutex.runExclusive(async () => {
        const product = ctx.request.body.data;
        const countingGroupId = ctx.query.id;
        const counting = await strapi.entityService.findMany(
          "api::counting.counting",
          {
            filters: {
              counting_group: {
                id: {
                  $eq: countingGroupId,
                },
              },
              variant: {
                sku: {
                  $eq: product.sku,
                },
              },
            },
          }
        );

        let countingRes;
        if (counting.length > 0) {
          countingRes = await strapi.entityService.update(
            "api::counting.counting",
            counting?.[0].id,
            {
              data: {
                variant: product.variant_id,
                scannedProducts: product.quantity,
                existingStock: product.existingStock,
                counting_group: countingGroupId,
                barcode: product.barcode,
              },
            }
          );
        } else {
          countingRes = await strapi.entityService.create(
            "api::counting.counting",
            {
              data: {
                variant: product.variant_id,
                scannedProducts: product.quantity,
                existingStock: product.existingStock,
                counting_group: countingGroupId,
                barcode: product.barcode,
                publishedAt: new Date(),
              },
            }
          );
        }

        ctx.body = countingRes;
      });
    },

    async getUnScannedStockInCountingGroup(ctx) {
      const countingGroupId = ctx.query.id;

      const productsToBeShown = await strapi
        .controller("api::variant.variant")
        .correctStockNotAdjustedWithCountingGroup({
          query: {
            id: countingGroupId,
          },
        });

      let countingData = [];
      for (let i = 0; i < productsToBeShown.length; i++) {
        const el = productsToBeShown[i];

        const countingFind = countingData.find(
          (counting) => counting.variant_id === el.variant_id
        );

        if (!countingFind && el.variant_id) {
          countingData.push(el);
        } else if (countingFind && el.variant_id) {
          countingData = countingData.map((counting) => ({
            ...counting,
            quantity:
              counting.variant_id === el.variant_id
                ? countingFind.quantity + el.quantity
                : counting.quantity,
          }));
        } else if (!el.variant_id && el?.countingId) {
          const res = await strapi.entityService.delete(
            "api::counting.counting",
            el.countingId
          );
        }
      }

      ctx.body = countingData;
    },

    async removeOrdersFromCountingGroup(ctx) {
      // Use Created At Date as per requirement and then un comment the code and use it
      const orders = await strapi.entityService.findMany("api::order.order", {
        filters: {
          createdAtShopify: {
            $eq: "2025-06-24",
          },
        },
        populate: {
          line_items: {
            fields: "*",
          },
        },
      });
      let updatedCountings = [];
      for (let i = 0; i < orders.length; i++) {
        const order = orders[i];
        for (let c1 = 0; c1 < order.line_items.length; c1++) {
          const lineItem = order.line_items[c1];
          try {
            const countings = await strapi.entityService.findMany(
              "api::counting.counting",
              {
                filters: {
                  counting_group: {
                    id: {
                      $eq: +ctx.query.id,
                    },
                  },
                  variant: {
                    sku: {
                      $eq: lineItem.sku,
                    },
                  },
                },
                populate: {
                  counting_group: {
                    populate: {
                      warehouse_destination: {
                        fields: "name",
                      },
                    },
                  },
                },
              }
            );
            if (
              countings.length > 0 &&
              countings[0].counting_group.warehouse_destination.name ===
                order.location_name
            ) {
              console.log(
                order.location_name,
                order.pos_location,
                countings,
                lineItem.quantity,
                String(+countings[0].scannedProducts - lineItem.quantity)
              );
              const countingUpdateRes = await strapi.entityService.update(
                "api::counting.counting",
                countings[0].id,
                {
                  data: {
                    scannedProducts: String(
                      +countings[0].scannedProducts - lineItem.quantity
                    ),
                  },
                }
              );
              updatedCountings.push(countingUpdateRes);
            }
          } catch (error) {
            console.log(error);
          }
        }
      }

      ctx.body = updatedCountings;
    },
  })
);
