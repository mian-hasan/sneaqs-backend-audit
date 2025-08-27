function getPaginatedData({ dataTobePaginated, pageSize, page }) {
  const paginatedProducts = dataTobePaginated.slice(
    (parseInt(page) - 1) * parseInt(pageSize),
    parseInt(page) * parseInt(pageSize)
  );
  const total = dataTobePaginated.length;
  return { paginatedProducts, total };
}

module.exports = { getPaginatedData };
