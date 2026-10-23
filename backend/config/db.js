import mongoose from "mongoose";
const connectDb=async()=>{
    try {
        await mongoose.connect(process.env.MONGODB_URL)
        console.log("DB connected")
    }catch (error) {
       console.error("DB connection failed", {
           name: error.name,
           code: error.code
       })
    }
}   
export default connectDb