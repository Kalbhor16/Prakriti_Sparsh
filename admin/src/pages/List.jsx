import React, { useContext, useEffect, useState } from 'react'
import Nav from '../component/Nav'
import SideBar from '../component/SideBar'
import { authDataContext } from '../context/AuthContext'
import axios from 'axios'

function List() {
  let [list,setList]=useState([])
  let{serverUrl}=useContext(authDataContext)
  const fetchList=async()=>{
    try {
      let result=await axios.get(serverUrl + "/api/product/list")
      setList(result.data)
      console.log(result.data)
    } catch (error) {
      console.log(error)
    }
  }
  const removeList=async(id)=>{
      try {
        let result=await axios.post(`${serverUrl}/api/product/remove/${id}`,{},{withCredentials:true})
        if(result.data){
          fetchList()
        }else{
          console.log("Failed to remove Product")
        }
      } catch (error) {
        console.log(error)
      }
  }
  useEffect(()=>{
    fetchList()
  },[])
  return (
    <div className='w-[100vw] min-h-[100vh] bg-gradient-to-b from-[#ACC8A2] via-[#BBCCAD] to-[#D0E4C2] text-[#1F3D2E]'>
      <Nav/>
      <div className='w-[100%] h-[100%] flex items-center justify-start'>
         <SideBar/>
         <div className='w-[82%] h-[100%] lg:ml-[320px] md:ml-[230px] mt-[70px] flex flex-col gap-[30px] overflow-x-hidden py-[50px] ml-[100px]'>
          <div className='w-[400px] h-[50px] text-[28px] md:text-[40px] mb-[20px] text-[#1F3D2E]'>All Listed Products</div>
          {
            list && list.length>0 ? (
              list.map((item, index)=>(
                <div className='w-[90%] md:h-[120px] h-[90px] bg-[#F4F8F1] rounded-xl flex items-center justify-start gap-[5px] md:gap-[30px] p-[10px] md:px-[30px]' key={index}>
                  <img src={item.image1} className='w-[30%] md:w-[120px] h-[90%] rounded-lg' alt="" />
                  <div className='w-[90%] h-[80%] flex flex-col items-start justify-center gap-[2px]'>
                    <div className='w-[100%] md:text-[20px] text-[15px] text-[#1F3D2E]'>{item.name || 'Unnamed product'}</div>
                    <div className='md:text-[20px] text-[15px] text-[#2D4638]'>{item.category || 'No category'}</div>
                    <div className='md:text-[20px] text-[15px] text-[#2D4638]'>₹ {item.price ?? 'N/A'}</div>
                  </div>
                  <div className='w-[10%] h-[100%] bg-transparent flex items-center justify-center'>
                    <span className='w-[35px] h-[30%] flex items-center justify-center rounded-md md:hover:bg-[#8B3A3A] md:hover:text-white cursor-pointer' onClick={()=>removeList(item._id)}>X</span>
                  </div>
                </div>
              ))
            ):(
              <div className='text-[#2D4638] text-lg'>No product available.</div>
            )
          }
         </div>
      </div>
    </div>
  )
}

export default List