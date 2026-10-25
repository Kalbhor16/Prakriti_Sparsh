import React, { useContext, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { BiSearchAlt } from 'react-icons/bi'
import { IoClose } from 'react-icons/io5'
import { useNavigate } from 'react-router-dom'
import { authDataContext } from '../context/AuthContext'
import { shopDataContext } from '../context/ShopContext'
import ProductPrice from './ProductPrice'

function SearchProducts({ products, onSelect }) {
  return (
    <div className="divide-y divide-gray-100">
      {products.map((product) => (
        <button
          key={product._id}
          type="button"
          onClick={() => onSelect(product)}
          className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition hover:bg-[#F2F7EF] focus:bg-[#F2F7EF] focus:outline-none"
        >
          <img
            src={product.image1}
            alt=""
            className="h-14 w-14 shrink-0 rounded-md object-cover"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-gray-800">
              {product.name}
            </span>
            <ProductPrice
              price={product.price}
              mrp={product.mrp}
              className="mt-0.5 scale-[0.8] origin-left"
            />
          </span>
        </button>
      ))}
    </div>
  )
}

function SearchBox() {
  const { search, setSearch } = useContext(shopDataContext)
  const { serverUrl } = useContext(authDataContext)
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [page, setPage] = useState(1)
  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const query = search.trim().replace(/\s+/g, ' ')
  const pageSize = 12

  useEffect(() => {
    if (!isOpen) return undefined
    inputRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !query) {
      setProducts([])
      setTotal(0)
      setLoading(false)
      setError('')
      return undefined
    }

    const controller = new AbortController()
    setProducts([])
    setLoading(true)
    setError('')
    const timer = setTimeout(async () => {
      try {
        const response = await axios.get(`${serverUrl}/api/product/search`, {
          params: {
            q: query,
            limit: isSubmitted ? pageSize : 6,
            page: isSubmitted ? page : 1,
            count: isSubmitted,
          },
          signal: controller.signal,
        })
        if (!Array.isArray(response.data?.products)) {
          throw new Error('Invalid search response')
        }
        setProducts(response.data.products)
        setTotal(Number(response.data.total) || 0)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.response?.data?.message || 'Search is unavailable. Please try again.')
          setProducts([])
          setTotal(0)
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [isOpen, isSubmitted, page, pageSize, query, serverUrl])

  const closeSearch = () => setIsOpen(false)

  const handleChange = (event) => {
    setSearch(event.target.value)
    setIsSubmitted(false)
    setPage(1)
  }

  const submitSearch = () => {
    if (!query) return
    setSearch(query)
    setIsSubmitted(true)
    setPage(1)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitSearch()
  }

  const selectProduct = (product) => {
    closeSearch()
    navigate(`/product/${product._id}`)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open product search"
        className="flex h-10 w-10 items-center justify-center rounded-full text-gray-700 transition hover:bg-gray-100 hover:text-[#1F4D3A]"
      >
        <BiSearchAlt className="h-[25px] w-[25px]" />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 px-3 pt-[88px] sm:px-6 sm:pt-[110px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSearch()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Search products"
            className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 sm:px-6">
              <h2 className="font-serif text-lg font-semibold text-[#1F4D3A]">
                Search products
              </h2>
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
              >
                <IoClose className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:px-6 sm:py-5">
              <div className="relative">
                <BiSearchAlt className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xl text-gray-500" />
                <input
                  ref={inputRef}
                  type="search"
                  value={search}
                  onChange={handleChange}
                  placeholder="Search products, categories, or keywords..."
                  aria-label="Search products"
                  aria-expanded={Boolean(query)}
                  className="h-12 w-full rounded-full border border-gray-300 pl-10 pr-4 text-sm outline-none transition focus:border-[#1F4D3A] focus:ring-2 focus:ring-green-100"
                />
              </div>
            </form>

            {query && (
              <div className="max-h-[min(60vh,520px)] overflow-y-auto border-t border-gray-100 px-4 py-3 sm:px-6">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-gray-800">
                    {isSubmitted ? 'Search results' : 'Suggestions'}
                  </h3>
                  {isSubmitted && !loading && !error && (
                    <span className="text-xs text-gray-500">{total} products</span>
                  )}
                </div>

                {loading ? (
                  <div role="status" className="py-8 text-center text-sm text-[#1F4D3A]">
                    Searching products...
                  </div>
                ) : error ? (
                  <div role="alert" className="py-8 text-center text-sm text-red-700">
                    {error}
                  </div>
                ) : products.length ? (
                  <>
                    <SearchProducts products={products} onSelect={selectProduct} />
                    {!isSubmitted && (
                      <button
                        type="button"
                        onClick={submitSearch}
                        className="mt-3 w-full rounded-full bg-[#1F4D3A] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#173c2d]"
                      >
                        See all results
                      </button>
                    )}
                    {isSubmitted && total > pageSize && (
                      <div className="flex items-center justify-center gap-4 border-t border-gray-100 pt-3">
                        <button
                          type="button"
                          onClick={() => setPage((current) => Math.max(current - 1, 1))}
                          disabled={page === 1}
                          className="rounded-full border border-[#1F4D3A] px-4 py-2 text-sm text-[#1F4D3A] disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <span className="text-sm text-gray-600">
                          Page {page} of {Math.ceil(total / pageSize)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPage((current) => Math.min(current + 1, Math.ceil(total / pageSize)))}
                          disabled={page >= Math.ceil(total / pageSize)}
                          className="rounded-full border border-[#1F4D3A] px-4 py-2 text-sm text-[#1F4D3A] disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-8 text-center text-sm text-gray-500">
                    {isSubmitted ? 'No matching products found.' : 'No suggestions found.'}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}

export default SearchBox
