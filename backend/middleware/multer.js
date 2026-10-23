import multer from 'multer'
import os from "os"
import path from "path"
import { randomUUID } from "crypto"
import fs from "fs/promises"

const storage = multer.diskStorage({
    destination: os.tmpdir(),
    filename: (req, file, cb) => {
        cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
    }
})

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024, files: 4, fields: 6 },
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) {
            return cb(new Error("Product files must be images"))
        }
        cb(null, true)
    }
})

const productImageFields = upload.fields([
    { name: "image1", maxCount: 1 },
    { name: "image2", maxCount: 1 },
    { name: "image3", maxCount: 1 },
    { name: "image4", maxCount: 1 },
])

const uploadProductImages = (req, res, next) => {
    productImageFields(req, res, async (error) => {
        if (!error) return next()

        const uploadedFiles = Object.values(req.files || {}).flat()
        await Promise.all(uploadedFiles.map(async (file) => {
            try {
                await fs.unlink(file.path)
            } catch (cleanupError) {
                if (cleanupError.code !== "ENOENT") {
                    console.error("Failed to remove temporary product image", cleanupError.code || cleanupError.name)
                }
            }
        }))

        if (error instanceof multer.MulterError) {
            const message = error.code === "LIMIT_FILE_SIZE"
                ? "Each product image must be 10 MB or smaller."
                : "Invalid product image upload. Please upload one image for each image field."
            return res.status(400).json({ message })
        }

        if (error.message === "Product files must be images") {
            return res.status(400).json({ message: error.message })
        }

        console.error("Product image upload processing failed", error.code || error.name)
        return res.status(500).json({ message: "Unable to process product images." })
    })
}

export default uploadProductImages
