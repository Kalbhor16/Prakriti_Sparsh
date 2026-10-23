import express from "express"
import dotenv from "dotenv"
import connectDb from "./config/db.js";
import cookieParser from "cookie-parser"
import authRoutes from "./routes/authRoutes.js";
import cors from "cors"
import userRoutes from "./routes/userRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import heroRoutes from "./routes/heroRoutes.js";
dotenv.config();
let port=process.env.PORT || 8000;
let app=express()

app.use(cors({
origin:["http://localhost:5173","http://localhost:5174","http://127.0.0.1:5173","http://127.0.0.1:5174","https://prakriti-sparsh-frontendone-ke02.onrender.com","https://prakriti-sparsh-admin.onrender.com"],
credentials:true 
}))
app.use(express.json())
app.use(cookieParser())
app.use("/api/auth",authRoutes)
app.use("/api/user",userRoutes)
app.use("/api/product",productRoutes)
app.use("/api/order",orderRoutes)
app.use("/api/hero",heroRoutes)


/*
app.get("/",(req,res)=>{
    res.send("Hello from server")
})
*/

app.listen(port,()=>{
    console.log("server is started");
    connectDb()
})
