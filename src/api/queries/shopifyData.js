const fetchDataFromShopify = async (query, variables, retries = 3) => {
  const graphqlEndpoint = `https://${process.env.SHOP_URL}/admin/api/unstable/graphql.json`;

  try {
    const response = await fetch(graphqlEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": process.env.API_KEY,
      },
      body: JSON.stringify({ query: query, variables: variables }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const parsed = await response.json();

    if (parsed.errors) {
      throw new Error(`GraphQL error: ${JSON.stringify(parsed.errors)}`);
    }

    return parsed;
  } catch (error) {
    console.error(`Attempt failed: ${error.message}`);
    if (retries > 0) {
      console.log(`Retrying... ${retries} retries left`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return fetchDataFromShopify(query, variables, retries - 1);
    } else {
      throw new Error("Max retries reached");
    }
  }
};

const shopifyDataMutation = async (mutationQuery, variables, retries = 3) => {
  const graphqlEndpoint = `https://${process.env.SHOP_URL}/admin/api/unstable/graphql.json`;

  try {
    const response = await fetch(graphqlEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": process.env.API_KEY,
      },
      body: JSON.stringify({ query: mutationQuery, variables: variables }),
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const parsed = await response.json();

    if (parsed.errors) {
      throw new Error(`GraphQL error: ${JSON.stringify(parsed.errors)}`);
    }

    return parsed;
  } catch (error) {
    console.error(`Attempt failed: ${error.message}`);
    if (retries > 0) {
      console.log(`Retrying... ${retries} retries left`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return shopifyDataMutation(mutationQuery, variables, retries - 1);
    } else {
      throw new Error("Max retries reached");
    }
  }
};

module.exports = { fetchDataFromShopify, shopifyDataMutation };
