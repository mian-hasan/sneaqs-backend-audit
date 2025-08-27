const allOrdersQuery = `
  query orders($first: Int, $after: String, $last: Int, $before: String, $query: String) {
    orders(
      first: $first
      after: $after
      last: $last
      before: $before
      query: $query
      reverse: true
    ) {
      edges {
        node {
          id
          name
          createdAt
          displayFinancialStatus
          displayFulfillmentStatus
          returnStatus
          cancelledAt
          agreements(first: 10) {
            nodes {
              happenedAt
              id
              sales(first: 5) {
                edges {
                  node {
                    id
                    actionType
                    totalAmount {
                      shopMoney {
                        amount
                      }
                    }
                    totalDiscountAmountAfterTaxes {
                      shopMoney {
                        amount
                      }
                    }
                    lineType
                    ... on ProductSale {
                      lineItem {
                        id
                      }
                    }
                  }
                }
              }
            }
          }
          totalPriceSet {
            shopMoney {
              amount
            }
          }
          lineItems(first: 5) {
            nodes {
              id
              quantity
              name
              originalUnitPriceSet {
                shopMoney {
                  amount
                }
              }
              product {
                id
              }
              sku
              variantTitle
              title
              image {
                url
              }
            }
          }
          customer {
            email
            firstName
            lastName
            defaultAddress {
              address1
              address2
              city
              country
              phone
              zip
            }
          }
          fulfillmentOrders(first: 10) {
            nodes {
              assignedLocation {
                location {
                  name
                  id
                }
              }
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        endCursor
        startCursor
      }
    }
  }
`;

const getAllOrdersWithNextPagePagination = allOrdersQuery;

const getAllOrdersWithPreviousPagePagination = allOrdersQuery;

const getSingleOrder = `
  query order($id: ID!) {
    order(id: $id) {
      id
      name
      createdAt
      displayFinancialStatus
      displayFulfillmentStatus
      returnStatus
      cancelledAt
      agreements(first: 10) {
        nodes {
          happenedAt
          id
          sales(first: 10) {
            edges {
              node {
                id
                actionType
                totalAmount {
                  shopMoney {
                    amount
                  }
                }
                totalDiscountAmountAfterTaxes {
                  shopMoney {
                    amount
                  }
                }
                lineType
                ... on ProductSale {
                  lineItem {
                    id
                  }
                }
              }
            }
          }
        }
      }
      returns(first: 10) {
        edges {
          node {
            id
            name
            returnLineItems(first: 10) {
              edges {
                node {
                  id
                  ... on ReturnLineItem {
                    fulfillmentLineItem {
                      lineItem {
                        name
                        sku
                        currentQuantity
                        quantity
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      totalPriceSet {
        shopMoney {
          amount
        }
      }
      lineItems(first: 10) {
        nodes {
          id
          quantity
          name
          originalUnitPriceSet {
            shopMoney {
              amount
            }
          }
          product {
            id
          }
          sku
          variantTitle
          title
          image {
            url
          }
        }
      }
      customer {
        email
        firstName
        lastName
        defaultAddress {
          address1
          address2
          city
          country
          phone
          zip
        }
      }
      fulfillmentOrders(first: 100) {
        nodes {
          assignedLocation {
            location {
              name
              id
            }
          }
        }
      }
    }
  }
`;

const getAllProducts = `
  query products($first: Int, $after: String, $query: String) {
    products(first: $first, after: $after, query: $query, reverse: true) {
      edges {
        node {
          descriptionHtml
          vendor
          id
          title
          variants(first: 50) {
            nodes {
              displayName
              barcode
              title
              sku
              id
              price
              inventoryQuantity
              selectedOptions {
                name
                value
                optionValue {
                  id
                }
              }
              inventoryItem {
                id
              }
            }
          }
          images(first: 1) {
            edges {
              node {
                url
              }
            }
          }
          options(first: 1) {
            id
          }
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        endCursor
        startCursor
      }
    }
  }
`;

const getSingleProduct = `
  query product($id: ID!) {
    product(id: $id) {
      id
      productType
      title
      images(first: 5) {
        edges {
          node {
            url
          }
        }
      }
      options(first: 1) {
        id
      }
      variants(first: 50) {
        nodes {
          displayName
          barcode
          title
          sku
          id
          price
          inventoryQuantity
          selectedOptions {
            name
            value
            optionValue {
              id
            }
          }
          inventoryItem {
            id
          }
        }
      }
    }
  }
`;

const updateShopifyProductOption = `
  mutation updateOption(
    $productId: ID!
    $option: OptionUpdateInput!
    $optionValuesToAdd: [OptionValueCreateInput!]
    $optionValuesToUpdate: [OptionValueUpdateInput!]
    $optionValuesToDelete: [ID!]
  ) {
    productOptionUpdate(
      productId: $productId
      option: $option
      optionValuesToAdd: $optionValuesToAdd
      optionValuesToUpdate: $optionValuesToUpdate
      optionValuesToDelete: $optionValuesToDelete
    ) {
      userErrors {
        field
        message
        code
      }
      product {
        id
        options {
          id
          name
          values
          position
          optionValues {
            id
            name
            hasVariants
          }
        }
        variants(first: 50) {
          nodes {
            id
            title
            selectedOptions {
              name
              value
            }
          }
        }
      }
    }
  }
`;

const getSingleProductVariant = `
  query productVariant($id: ID!) {
  productVariant(id: $id) {
    displayName
    sku
    inventoryItem {
      id
      inventoryLevels(first: 10) {
        nodes {
          location {
            name
          }
          quantities(names: "available") {
            quantity
          }
        }
      }
    }
  }
}
`;

const verifyShop = `
  {
    shop {
      name
    }
  }
`;

const getInventoryItems = `
  query inventoryItems($first: Int, $query: String, $locationId: ID!) {
    inventoryItems(first: $first, query: $query) {
      edges {
        node {
          id
          sku
          inventoryLevel(locationId: $locationId) {
            id
            quantities(names: "available") {
              quantity
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        endCursor
        startCursor
      }
    }
  }
`;

const getSingleInventoryItem = `
  query inventoryItem($id: ID!) {
    inventoryItem(id: $id) {
      id
      sku
    }
  }
`;

const checkProductAvailability = `
  query inventoryItems($first: Int, $query: String) {
    inventoryItems(first: $first, query: $query) {
      edges {
        node {
          id
          sku
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        endCursor
        startCursor
      }
    }
  }
`;

const getShopLocations = `
  query locations($query: String) {
    locations(first: 10, query: $query) {
      edges {
        node {
          id
          name
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        endCursor
        startCursor
      }
    }
  }
`;

const getShopSingleLocation = `
  query location($id: ID!) {
    location(id: $id) {
      id
      name
    }
  }
`;

const pushStockOverShopify = `mutation InventorySet($input: InventorySetQuantitiesInput!) {
  inventorySetQuantities(input: $input) {
    inventoryAdjustmentGroup {
      createdAt
      reason
      referenceDocumentUri
      changes {
        name
        delta
      }
    }
    userErrors {
      field
      message
    }
  }
}`;

const inventoryActivation = `mutation inventoryBulkToggleActivation($inventoryItemId: ID!, $inventoryItemUpdates: [InventoryBulkToggleActivationInput!]!) {
  inventoryBulkToggleActivation(inventoryItemId: $inventoryItemId, inventoryItemUpdates: $inventoryItemUpdates) {
    inventoryItem {
      id
    }
    inventoryLevels {
      id
      quantities(names: ["available"]) {
        name
        quantity
      }
      location {
        id
      }
    }
    userErrors {
      field
      message
      code
    }
  }
}`;

const createProduct = `
  mutation productCreate($input: ProductInput!, $media: [CreateMediaInput!]) {
    productCreate(media: $media, input: $input) {
      product {
        id
        title
      }
    }
  }
`;

const createProductVariant = `
  mutation productVariantsBulkCreate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkCreate(productId: $productId, variants: $variants) {
      product {
        id
      }
      productVariants {
        createdAt
        displayName
        id
        title
        inventoryItem {
          sku
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const updateShopifyProduct = `
  mutation productUpdate($input: ProductInput!, $media: [CreateMediaInput!]) {
    productUpdate(input: $input, media: $media) {
      product {
        id
        options {
          id
          name
        }
        variants(first: 50) {
          nodes {
            sku
            selectedOptions {
              optionValue {
                id
                name
              }
            }
          }
        }
      }
    }
  }
`;

const productVariantUpdate = `
  mutation productVariantsBulkUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkUpdate(productId: $productId, variants: $variants) {
      product {
        id
      }
      productVariants {
        createdAt
        displayName
        id
        title
        inventoryItem {
          sku
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const bulkDeleteProductVariants = `
  mutation bulkDeleteProductVariants($productId: ID!, $variantsIds: [ID!]!) {
    productVariantsBulkDelete(productId: $productId, variantsIds: $variantsIds) {
      product {
        id
        title
        productType
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const createVariantOptions = `
  mutation createOptions($productId: ID!, $options: [OptionCreateInput!]!) {
    productOptionsCreate(productId: $productId, options: $options) {
      userErrors {
        field
        message
        code
      }
      product {
        id
        variants(first: 50) {
          nodes {
            id
            title
            selectedOptions {
              optionValue {
                id
              }
            }
          }
        }
        options {
          id
          name
          optionValues {
            id
            name
            hasVariants
          }
        }
      }
    }
  }
`;

const getShopifyProductVariant = `
  query productVariants($query: String) {
    productVariants(first: 1, query: $query) {
      nodes {
        id
        sku
        barcode
        price
        selectedOptions {
          optionValue {
            id
          }
        }
      }
    }
  }
`;

const getProductVariantInventoryItem = `
  query productVariant($id: ID!, $locationId: ID!) {
    productVariant(id: $id) {
      displayName
      sku
      inventoryItem {
        id
        inventoryLevel(locationId: $locationId) {
          quantities(names: "available") {
            quantity
          }
        }
      }
    }
  }
`;

module.exports = {
  getShopifyProductVariant,
  createVariantOptions,
  bulkDeleteProductVariants,
  productVariantUpdate,
  updateShopifyProduct,
  createProductVariant,
  createProduct,
  pushStockOverShopify,
  getShopSingleLocation,
  getShopLocations,
  checkProductAvailability,
  getSingleInventoryItem,
  getInventoryItems,
  verifyShop,
  getSingleProductVariant,
  updateShopifyProductOption,
  getSingleProduct,
  getAllProducts,
  getSingleOrder,
  getAllOrdersWithPreviousPagePagination,
  getAllOrdersWithNextPagePagination,
  getProductVariantInventoryItem,
  inventoryActivation,
};
