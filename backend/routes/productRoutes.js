import express from "express"
import { addProduct, listProduct, removeProduct, getProductById, searchProducts } from "../controller/productController.js"
import uploadProductImages from "../middleware/multer.js"
import adminAuth from "../middleware/adminAuth.js"

const productRoutes = express.Router()
productRoutes.post("/addproduct", adminAuth, uploadProductImages, addProduct)
productRoutes.get("/list",listProduct)
productRoutes.get("/search", searchProducts)
productRoutes.get("/detail/:id", getProductById)
productRoutes.post("/remove/:id",adminAuth,removeProduct)
export default productRoutes
