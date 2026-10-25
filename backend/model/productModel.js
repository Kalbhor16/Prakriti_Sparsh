import mongoose from "mongoose";
const productSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    image1:{
        type:String,
        required:true
    },
    image2:{
        type:String,
        required:true
    },
     image3:{
        type:String,
        required:true
    },
     image4:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    price:{
        type:Number,
        required:true,
        min:0.01
    },
    mrp:{
        type:Number,
        min:0.01
    },
    category:{
        type:String,
        required:true
    },
    subCategory:{
        type:String,
        required:true
    },
    date:{
        type:Number,
        required:true
    },
    bestseller:{
        type:Boolean
    }  
},{timestamps:true})

productSchema.index({ category: 1, subCategory: 1, date: -1 })
productSchema.index({ subCategory: 1, date: -1 })
productSchema.index({ date: -1 })
productSchema.index({ price: 1 })

const Product=mongoose.model("Product",productSchema)

export default Product