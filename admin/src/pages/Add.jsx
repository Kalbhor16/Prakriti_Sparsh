import React, { useContext, useState } from 'react'
import Nav from '../component/Nav'
import SideBar from '../component/SideBar'
import upload from '../assets/Upload.png'
import { authDataContext } from '../context/AuthContext'
import axios from 'axios'
function Add() {
  let [image1, setImage1] = useState(null)
  let [image2, setImage2] = useState(null)
  let [image3, setImage3] = useState(null)
  let [image4, setImage4] = useState(null)
  let [name, setName] = useState("")
  let [description, setDescription] = useState("")
  let [category, setCategory] = useState("Men")
  let [price, setPrice] = useState("")
  let [mrp, setMrp] = useState("")
  let [subCategory, setSubCategory] = useState("Syrup")
  let [bestSeller, setBestSeller] = useState(false)
  let [errorMessage, setErrorMessage] = useState("")
  let [successMessage, setSuccessMessage] = useState("")
  let [isSubmitting, setIsSubmitting] = useState(false)
  let { serverUrl } = useContext(authDataContext)

  const handleAddProduct=async(e)=>{
      e.preventDefault()
      const form = e.currentTarget
      setErrorMessage("")
      setSuccessMessage("")

      const images = [image1, image2, image3, image4]
      if (images.some((image) => !image)) {
        setErrorMessage("Please select all four product images.")
        return
      }

      setIsSubmitting(true)
      try {
          let formData=new FormData()
          formData.append("name",name)
          formData.append("description",description)
          formData.append("price",price)
          if (mrp) formData.append("mrp",mrp)
          formData.append("subCategory",subCategory)
          formData.append("category",category)
          formData.append("bestseller",bestSeller)
          images.forEach((image, index) => {
            formData.append(`image${index + 1}`, image)
          })
          let result=await axios.post(serverUrl + "/api/product/addproduct", formData, {withCredentials:true})
          form.reset()
          setName("")
          setDescription("")
          setImage1(null)
          setImage2(null)
          setImage3(null)
          setImage4(null)
          setPrice("")
          setMrp("")
          setBestSeller(false)
          setCategory("Men")
          setSubCategory("Syrup")
          setSuccessMessage(result.data.message || "Product added successfully.")
        } catch (error) {
          setErrorMessage(
            error.response?.data?.message ||
            "Could not add the product. Check your connection and try again."
          )
        } finally {
          setIsSubmitting(false)
        }
  }
  return (
    <div className='w-[100vw] min-h-[100vh] bg-gradient-to-b from-[#ACC8A2] via-[#BBCCAD] to-[#D0E4C2] text-[#1F3D2E] overflow-x-hidden relative'>
      <Nav />
      <SideBar />
      <div className='w-[82%] h-[100%] flex items-center justify-start overflow-x-hidden absolute right-0 bottom-[1%]'>
        <form action="" onSubmit={handleAddProduct} className='w-[100%] md:w-[90%] h-[100%] mt-[70px] flex flex-col gap-[30px] py-[60px] px-[30px] md:px-[60px]'>
          <div className='w-[400px] h-[50px] text-[25px] md:text-[40px] text-[#1F3D2E]'>Add Product Page</div>
          {errorMessage && <p role="alert" className="text-[#8B3A3A] bg-[#F4F8F1] rounded px-4 py-2">{errorMessage}</p>}
          {successMessage && <p role="status" className="text-[#1F4D3A] bg-[#F4F8F1] rounded px-4 py-2">{successMessage}</p>}
          <p className='text-[20px] md:text-[25px] font-semibold'>Upload Image</p>
          <div className="w-full flex items-center justify-start gap-4">
            <label htmlFor="image1" className='w-[65px] h-[65px] md:w-[100px] md:h-[100px] cursor-pointer hover:border-[#406F3A]'>
              <img src={!image1 ? upload : URL.createObjectURL(image1)} alt="" className='w-[80%] h-[80%] rounded-lg shadow-2xl hover:border-[#406F3A] border-[2px] border-[#D7E8D2]' />
              <input type="file" id='image1' accept="image/*" hidden onChange={(e) => setImage1(e.target.files?.[0] ?? null)} />
            </label>
            <label htmlFor="image2" className='w-[65px] h-[65px] md:w-[100px] md:h-[100px] cursor-pointer hover:border-[#406F3A]'>
              <img src={!image2 ? upload : URL.createObjectURL(image2)} alt="" className='w-[80%] h-[80%] rounded-lg shadow-2xl hover:border-[#406F3A] border-[2px] border-[#D7E8D2]' />
              <input type="file" id='image2' accept="image/*" hidden onChange={(e) => setImage2(e.target.files?.[0] ?? null)} />
            </label>
            <label htmlFor="image3" className='w-[65px] h-[65px] md:w-[100px] md:h-[100px] cursor-pointer hover:border-[#406F3A]'>
              <img src={!image3 ? upload : URL.createObjectURL(image3)} alt="" className='w-[80%] h-[80%] rounded-lg shadow-2xl hover:border-[#406F3A] border-[2px] border-[#D7E8D2]' />
              <input type="file" id='image3' accept="image/*" hidden onChange={(e) => setImage3(e.target.files?.[0] ?? null)} />
            </label>
            <label htmlFor="image4" className='w-[65px] h-[65px] md:w-[100px] md:h-[100px] cursor-pointer hover:border-[#406F3A]'>
              <img src={!image4 ? upload : URL.createObjectURL(image4)} alt="" className='w-[80%] h-[80%] rounded-lg shadow-2xl hover:border-[#406F3A] border-[2px] border-[#D7E8D2]' />
              <input type="file" id='image4' accept="image/*" hidden onChange={(e) => setImage4(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <div className='w-[80%] h-[100px] flex items-start justify-center flex-col gap-[10px]'>
            <p className='text-[20px] md:text-[25px] font-semibold'>Product Name</p>
            <input type="text" placeholder='Type here' className='w-[600px] max-w-[98%] h-[40px] rounded-lg hover:border-[#406F3A] border-[2px] border-[#D7E8D2] cursor-pointer bg-[#F4F8F1] px-[20px] text-[18px] text-[#1A2517] placeholder:text-[#2D4638]/60' onChange={(e)=>setName(e.target.value)} value={name}  required/>
          </div>
          <div className='w-[80%] flex items-start justify-center flex-col gap-[10px]'>
            <p className='text-[20px] md:text-[25px] font-semibold'>Product Description</p>
            <textarea type="text" placeholder='Type here' className='w-[600px] max-w-[98%] h-[100px] rounded-lg hover:border-[#406F3A] border-[2px] border-[#D7E8D2] cursor-pointer bg-[#F4F8F1] px-[20px] py-[10px] text-[18px] text-[#1A2517] placeholder:text-[#2D4638]/60' onChange={(e)=>setDescription(e.target.value)} value={description}  required/>
          </div>
          <div className='w-[80%] flex items-center gap-[10px] flex-wrap'>
            <div className='md:w-[30%] w-[80%] flex items-start sm:justify-center flex-col gap-[10px]'>
              <p className='text-[20px] md:text-[25px] font-semibold w-[100%]'>Product Category</p>
              <select name="" id="" className='bg-[#F4F8F1] text-[#1A2517] w-[60%] px-[10px] py-[7px] rounded-lg hover:border-[#406F3A] border-[2px] border-[#D7E8D2]' onChange={(e)=>setCategory(e.target.value)} value={category}  required>
                <option value="Cosmetic">Cosmetic</option>
                <option value="Herbal Syrup">Herbal Syrup</option>
              </select>
            </div>
            <div className='md:w-[30%] w-[80%] flex items-start sm:justify-center flex-col gap-[10px]'>
              <p className='text-[20px] md:text-[25px] font-semibold w-[100%]'>Sub-Category</p>
              <select name="" id="" className='bg-[#F4F8F1] text-[#1A2517] w-[60%] px-[10px] py-[7px] rounded-lg hover:border-[#406F3A] border-[2px] border-[#D7E8D2]' onChange={(e)=>setSubCategory(e.target.value)} value={subCategory}>
                 <option value="Capsules">Capsules</option>
                <option value="Tablets">Tablets</option>
                <option value="Herbal Juice">Herbal Juice</option>
              </select>
            </div>
          </div>
          <div className='w-[80%] flex flex-wrap items-start gap-[20px]'>
            <div className='flex flex-col gap-[10px]'>
              <p className='text-[20px] md:text-[25px] font-semibold'>Selling Price</p>
            <input type="number" min="0.01" step="0.01" placeholder='₹ 2000' className='w-[600px] max-w-[98%] h-[40px] rounded-lg hover:border-[#406F3A] border-[2px] border-[#D7E8D2] cursor-pointer bg-[#F4F8F1] px-[20px] text-[18px] text-[#1A2517] placeholder:text-[#2D4638]/60'onChange={(e)=>setPrice(e.target.value)} value={price} required/>
            </div>
            <div className='flex flex-col gap-[10px]'>
              <p className='text-[20px] md:text-[25px] font-semibold'>MRP (optional)</p>
              <input type="number" min="0.01" step="0.01" placeholder='₹ 2500' className='w-[600px] max-w-[98%] h-[40px] rounded-lg hover:border-[#406F3A] border-[2px] border-[#D7E8D2] cursor-pointer bg-[#F4F8F1] px-[20px] text-[18px] text-[#1A2517] placeholder:text-[#2D4638]/60' onChange={(e)=>setMrp(e.target.value)} value={mrp}/>
            </div>
          </div>
          <div className='w-[80%] flex items-center justify-start gap-[10px] mt-[20px]'>
            <input type="checkbox" id='checkbox' className='w-[25px] h-[25px] cursor-pointer' checked={bestSeller} onChange={(e)=>setBestSeller(e.target.checked)}/>
            <label htmlFor="checkbox" className='text-[18px] md:text-[22px] font-semibold'>
              Add to BestSeller
            </label>
          </div>
          <button type="submit" disabled={isSubmitting} className='w-[140px] px-[20px] py-[20px] rounded-xl bg-[#1F4D3A] flex items-center justify-center gap-[10px] text-white active:bg-[#214D39] active:text-white cursor-pointer active:border-[2px] border-[#D7E8D2] disabled:opacity-60'>{isSubmitting ? "Adding..." : "Add Product"}</button>
        </form>
      </div>
    </div>
  )
}

export default Add