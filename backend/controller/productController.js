import uploadLoadCloudinary from "../config/cloudinary.js"
import Product from "../model/productModel.js"
import fs from "fs/promises"

const cleanupProductUploads = async (files) => {
    const uploadedFiles = Object.values(files || {}).flat()
    await Promise.all(uploadedFiles.map(async (file) => {
        try {
            await fs.unlink(file.path)
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error("Failed to remove temporary product image", error.code || error.name)
            }
        }
    }))
}

export const addProduct =async(req, res)=>{
    let stage = "validation"
    try {
        const { name, description, price, category, subCategory, bestseller } = req.body
        const requiredTextFields = { name, description, category, subCategory }
        for (const [field, value] of Object.entries(requiredTextFields)) {
            if (typeof value !== "string" || value.trim() === "") {
                return res.status(400).json({ message: `${field} is required.` })
            }
        }

        const numericPrice = Number(price)
        if (price === undefined || !Number.isFinite(numericPrice) || numericPrice <= 0) {
            return res.status(400).json({ message: "Price must be a number greater than zero." })
        }

        if (bestseller !== "true" && bestseller !== "false") {
            return res.status(400).json({ message: "Bestseller must be true or false." })
        }

        const imageFiles = req.files || {}
        const requiredImages = ["image1", "image2", "image3", "image4"]
        const missingImage = requiredImages.find((field) => !imageFiles[field]?.[0])
        if (missingImage) {
            return res.status(400).json({ message: `Please upload ${missingImage}.` })
        }

        stage = "Cloudinary upload"
        const imageUrls = []
        for (const field of requiredImages) {
            imageUrls.push(await uploadLoadCloudinary(imageFiles[field][0].path))
        }

        let productData={
            name: name.trim(),
            description: description.trim(),
            price: numericPrice,
            category: category.trim(),
            subCategory: subCategory.trim(),
            bestseller:bestseller ==="true"? true:false,
            date:Date.now(),
            image1: imageUrls[0],
            image2: imageUrls[1],
            image3: imageUrls[2],
            image4: imageUrls[3]
        }
        stage = "MongoDB save"
        let product =await Product.create(productData)
        return res.status(201).json({ message: "Product added successfully.", product })
    } catch (error) {
        console.error("Add product failed", {
            stage,
            name: error.name,
            code: error.code || error.http_code,
            causeName: error.cause?.name,
            causeCode: error.cause?.code || error.cause?.http_code
        })
        if (error.name === "CloudinaryConfigurationError") {
            return res.status(500).json({ message: "Image storage is not configured on the server." })
        }
        if (error.name === "CloudinaryUploadError") {
            return res.status(502).json({ message: "Image storage could not upload the product images. Please try again." })
        }
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: "Product data is invalid. Please check the submitted fields." })
        }
        return res.status(500).json({ message: "Unable to save the product. Please try again later." })
    } finally {
        await cleanupProductUploads(req.files)
    }
}

export const listProduct=async(req,res)=>{
    try {
        const product=await Product.find({});
        return res.status(200).json(product)
    } catch (error) {
        console.log("ListProduct error")
        return res.status(500).json({message:`ListProduct error ${error}`})
    }
}
export const removeProduct=async(req,res)=>{
    try {
        let {id}=req.params;
        const product=await Product.findByIdAndDelete(id)
        return res.status(200).json(product)
    } catch (error) {
        console.log("RemoveProduct Error")
        return res.status(500).json({message:`RemoveProduct Error ${error}`})
    }
}

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params
    const product = await Product.findById(id)
    if (!product) {
      return res.status(404).json({ message: 'Product not found' })
    }
    return res.status(200).json(product)
  } catch (error) {
    console.error('GetProductById Error:', error)
    return res.status(500).json({ message: `GetProductById Error ${error}` })
  }
} 