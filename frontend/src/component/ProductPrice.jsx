import React from 'react'

function ProductPrice({ price, mrp, currency = '₹', className = '' }) {
  const sellingPrice = Number(price)
  const hasValidPrice = price !== null && price !== '' && Number.isFinite(sellingPrice) && sellingPrice > 0

  if (!hasValidPrice) return null

  const originalPrice = Number(mrp)
  const hasDiscount = mrp !== null && mrp !== '' && Number.isFinite(originalPrice) &&
    originalPrice > sellingPrice
  const discount = hasDiscount
    ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
    : 0
  const formatPrice = (value) => new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(value)

  return (
    <div className={`flex min-w-0 flex-col items-start gap-1 ${className}`}>
      {hasDiscount && discount > 0 && (
        <span className="rounded-full bg-[#F0E8DA] px-3 py-1 text-xs font-medium leading-4 text-[#463D32]">
          Upto {discount}% Off
        </span>
      )}
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-lg font-bold text-black">
          {currency} {formatPrice(sellingPrice)}
        </span>
        {hasDiscount && (
          <span className="text-sm text-gray-500 line-through">
            MRP {currency} {formatPrice(originalPrice)}
          </span>
        )}
      </div>
    </div>
  )
}

export default ProductPrice
