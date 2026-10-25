import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { shopDataContext } from '../context/ShopContext'
import ProductPrice from './ProductPrice'


function Card({ name, image, id, price, mrp }) {
  let { currency, addToCart } = useContext(shopDataContext)
  let navigate = useNavigate()

  const handleAddToCart = (e) => {
    e.stopPropagation()
    addToCart({ _id: id, name, image, price }, 1)
  }

  return (
    <div onClick={() => navigate(`/product/${id}`)} className='w-[300px] max-w-[90%] h-[400px] bg-[#ffffff0a] backdrop:blur-lg rounded-lg hover:scale-[102%] flex items-start justify-start flex-col p-[10px] cursor-pointer border-[1px] border-[#80808049]'>
      <div className='relative w-full h-[62%]'>
        <img src={image} alt="" className='w-[100%] h-full rounded-sm object-cover' />
      </div>
      <div className='w-full min-h-0 mt-2'>
        <div className='truncate text-[#1A2517] font-bold text-[18px]'>{name}</div>
        <ProductPrice price={price} mrp={mrp} currency={currency} className="mt-1" />
      </div>
      <button
        onClick={handleAddToCart}
        className='mt-auto w-full rounded-lg bg-[#8B3A3A] px-3 py-2 text-sm font-semibold font-poppins text-white'
      >
        Add to Cart
      </button>
    </div>
  )
}

export default Card