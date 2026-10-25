import React, { useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaChevronRight, FaChevronDown } from "react-icons/fa";
import { FiSliders } from "react-icons/fi";
import Title from "../component/Title";
import { shopDataContext } from "../context/ShopContext";
import Card from "../component/Card";

function Collection() {
  const [showFilter, setShowFilter] = useState(false);

  const {
    products,
    search,
    setSearch,
    serverUrl,
    isProductsLoading,
    productsError,
  } = useContext(shopDataContext);

  const [searchProducts, setSearchProducts] = useState([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [category, setCategory] = useState([]);
  const [subCategory, setSubCategory] = useState([]);
  const [sortType, setSortType] = useState("newest");
  const [page, setPage] = useState(1);
  const normalizedSearch = search.trim().replace(/\s+/g, " ");
  const pageSize = 12;

  const toggleCategory = (e) => {
    const value = e.target.value;

    if (category.includes(value)) {
      setCategory((prev) => prev.filter((item) => item !== value));
    } else {
      setCategory((prev) => [...prev, value]);
    }
  };

  const toggleSubCategory = (e) => {
    const value = e.target.value;

    if (subCategory.includes(value)) {
      setSubCategory((prev) => prev.filter((item) => item !== value));
    } else {
      setSubCategory((prev) => [...prev, value]);
    }
  };

  const filteredProducts = useMemo(() => {
    let result = products.filter((item) =>
      (!category.length || category.includes(item.category)) &&
      (!subCategory.length || subCategory.includes(item.subCategory))
    );
    const sorters = {
      newest: (left, right) => Number(right.date || 0) - Number(left.date || 0),
      "price-low-high": (left, right) => Number(left.price || 0) - Number(right.price || 0),
      "price-high-low": (left, right) => Number(right.price || 0) - Number(left.price || 0),
    };
    return result.sort(sorters[sortType]);
  }, [products, category, subCategory, sortType]);

  useEffect(() => {
    setPage(1);
  }, [normalizedSearch, category, subCategory, sortType]);

  useEffect(() => {
    if (!normalizedSearch) {
      setSearchProducts([]);
      setSearchTotal(0);
      setSearchError("");
      setSearchLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setSearchLoading(true);
    setSearchError("");
    const timer = setTimeout(async () => {
      try {
        const response = await axios.get(`${serverUrl}/api/product/search`, {
          params: {
            q: normalizedSearch,
            category: category.join(","),
            subCategory: subCategory.join(","),
            sort: sortType,
            page,
            limit: pageSize,
          },
          signal: controller.signal,
        });
        if (!Array.isArray(response.data?.products)) {
          throw new Error("Invalid search response");
        }
        setSearchProducts(response.data.products);
        setSearchTotal(Number(response.data.total) || 0);
      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchError(error.response?.data?.message || "Unable to search products. Please try again.");
          setSearchProducts([]);
          setSearchTotal(0);
        }
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [normalizedSearch, category, subCategory, sortType, page, pageSize, serverUrl]);

  const visibleProducts = normalizedSearch
    ? searchProducts
    : filteredProducts.slice((page - 1) * pageSize, page * pageSize);
  const resultCount = normalizedSearch ? searchTotal : filteredProducts.length;
  const totalPages = Math.ceil(resultCount / pageSize);
  const loading = normalizedSearch ? searchLoading : isProductsLoading;
  const error = normalizedSearch ? searchError : productsError;

  const clearFilters = () => {
    setCategory([]);
    setSubCategory([]);
  };

  return (
    <main
      className="
        w-full
        min-h-screen
       bg-gradient-to-b from-[#ACC8A2] via-[#BBCCAD] to-[#D0E4C2] 
        pt-[80px]
        md:pt-[90px]
        pb-[90px]
        overflow-x-hidden
      "
    >
      <div className="md:hidden px-4 pt-5">
        <button
          onClick={() => setShowFilter((prev) => !prev)}
          className="
            w-full
            h-[48px]
            flex
            items-center
            justify-center
            gap-2
            rounded-xl
            bg-[#1F4D3A]
            text-white
            font-semibold
            shadow-md
            active:scale-[0.98]
            transition
          "
        >
          <FiSliders className="text-lg" />

          {showFilter ? "Hide Filters" : "Show Filters"}

          {showFilter ? (
            <FaChevronDown className="text-sm" />
          ) : (
            <FaChevronRight className="text-sm" />
          )}
        </button>
      </div>

      <div className="w-full max-w-[1600px] mx-auto flex flex-col md:flex-row">
        <aside
          className={`
            w-full
            md:w-[260px]
            lg:w-[280px]
            md:min-h-[calc(100vh-90px)]
            px-4
            md:px-5
            lg:px-6
            pt-5
            md:pt-8
            shrink-0
            ${showFilter ? "block" : "hidden md:block"}
          `}
        >
          <div
            className="
              bg-white
              rounded-2xl
              shadow-sm
              border
              border-gray-200
              p-5
              sticky
              top-[105px]
            "
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">
                  Filters
                </h2>

                <p className="text-xs text-gray-500 mt-1">
                  Refine your products
                </p>
              </div>

              {(category.length > 0 || subCategory.length > 0) && (
                <button
                  onClick={clearFilters}
                  className="
                    text-xs
                    text-[#F83EAD]
                    font-medium
                    hover:underline
                  "
                >
                  Clear All
                </button>
              )}
            </div>
            <div className="border-t border-gray-200 pt-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4">
                CATEGORIES
              </h3>

              <div className="space-y-3">
                {["Cosmetic", "Herbal Syrup"].map((item) => (
                  <label
                    key={item}
                    className="
                      flex
                      items-center
                      gap-3
                      text-sm
                      text-gray-600
                      cursor-pointer
                      hover:text-[#F83EAD]
                      transition
                    "
                  >
                    <input
                      type="checkbox"
                      value={item}
                      checked={category.includes(item)}
                      onChange={toggleCategory}
                      className="
                        w-4
                        h-4
                        accent-[#F83EAD]
                        cursor-pointer
                      "
                    />

                    {item}
                  </label>
                ))}
              </div>
            </div>
            <div className="border-t border-gray-200 mt-6 pt-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4">
                SUB-CATEGORIES
              </h3>

              <div className="space-y-3">
                {["Capsules", "Tablets", "Herbal Juice"].map((item) => (
                  <label
                    key={item}
                    className="
                      flex
                      items-center
                      gap-3
                      text-sm
                      text-gray-600
                      cursor-pointer
                      hover:text-[#F83EAD]
                      transition
                    "
                  >
                    <input
                      type="checkbox"
                      value={item}
                      checked={subCategory.includes(item)}
                      onChange={toggleSubCategory}
                      className="
                        w-4
                        h-4
                        accent-[#F83EAD]
                        cursor-pointer
                      "
                    />

                    {item}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>
        <section className="flex-1 min-w-0 px-4 md:px-5 lg:px-8 pt-6 md:pt-8">

          <div
            className="
              flex
              flex-col
              sm:flex-row
              sm:items-center
              sm:justify-between
              gap-4
              mb-7
            "
          >
            <Title
            text1="ALL"
            text2="COLLECTIONS"
            />

            <div className="flex flex-wrap items-center gap-3">
            <div className="w-fit rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-600 shadow-sm">
              {resultCount} Products
            </div>
            <label className="sr-only" htmlFor="collection-sort">Sort products</label>
            <select
              id="collection-sort"
              value={sortType}
              onChange={(event) => setSortType(event.target.value)}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 shadow-sm outline-none focus:border-[#1F4D3A]"
            >
              <option value="newest">Newest</option>
              <option value="price-low-high">Price: Low to High</option>
              <option value="price-high-low">Price: High to Low</option>
            </select>
            </div>
          </div>
          {loading ? (
            <div role="status" className="min-h-[220px] flex items-center justify-center text-sm text-[#1F4D3A]">
            {normalizedSearch ? "Searching products..." : "Loading products..."}
            </div>
          ) : error ? (
            <div role="alert" className="min-h-[220px] flex items-center justify-center text-center text-sm text-red-800">
            {error}
            </div>
          ) : visibleProducts.length > 0 ? (
            <div
              className="
                grid
                grid-cols-2
                sm:grid-cols-2
                md:grid-cols-3
                lg:grid-cols-4
                xl:grid-cols-5
                gap-4
                sm:gap-5
                lg:gap-6
              "
            >
              {visibleProducts.map((item) => (
                <Card
                  key={item._id}
                  id={item._id}
                  name={item.name}
                  price={item.price}
                  mrp={item.mrp}
                  image={item.image1}
                />
              ))}
            </div>
          ) : (
            <div
              className="
                min-h-[400px]
                flex
                flex-col
                items-center
                justify-center
                bg-white
                rounded-2xl
                border
                border-gray-200
                shadow-sm
                px-5
                text-center
              "
            >
              <div className=" w-16 h-16 rounded-full bg-pink-100 flex items-center justify-center text-2xl mb-4 " >🌿 </div>
              <h2 className="text-xl font-semibold text-gray-800">
                {normalizedSearch ? "No Matching Products" : "No Products Found"}
              </h2>

              <p className="text-sm text-gray-500 mt-2 max-w-[350px]">
                Try changing your search or removing some filters to find
                more products.
              </p>

              <button
                onClick={() => {
                  clearFilters();
                  if (normalizedSearch) setSearch("");
                }}
                className="
                  mt-5
                  px-5
                  py-2.5
                  bg-[#F83EAD]
                  text-white
                  rounded-full
                  text-sm
                  font-medium
                  hover:bg-[#e92d9c]
                  transition
                "
              >
                {normalizedSearch ? "Clear Search and Filters" : "Clear Filters"}
              </button>
            </div>
          )}
          {!loading && !error && totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
                disabled={page === 1}
                className="rounded-full border border-[#1F4D3A] px-4 py-2 text-sm text-[#1F4D3A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-gray-700">Page {page} of {totalPages}</span>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(current + 1, totalPages))}
                disabled={page >= totalPages}
                className="rounded-full border border-[#1F4D3A] px-4 py-2 text-sm text-[#1F4D3A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default Collection;