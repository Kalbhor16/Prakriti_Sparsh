import multer from "multer"
import os from "os"
import path from "path"
import { randomUUID } from "crypto"
import fs from "fs/promises"

const heroImageUpload = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (req, file, cb) => {
      cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 2, fields: 6 },
  fileFilter: (req, file, cb) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(new Error("Hero files must be JPEG, PNG, or WebP images"))
    }
    cb(null, true)
  },
}).fields([
  { name: "image", maxCount: 1 },
  { name: "mobileImage", maxCount: 1 },
])

const uploadHeroImage = (req, res, next) => {
  heroImageUpload(req, res, async (error) => {
    if (!error) return next()

    const uploadedFiles = Object.values(req.files || {}).flat()
    await Promise.all(uploadedFiles.map(async (file) => {
      try {
        await fs.unlink(file.path)
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          console.error("Failed to remove temporary hero image", cleanupError.code || cleanupError.name)
        }
      }
    }))

    if (error instanceof multer.MulterError) {
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "The hero image must be 10 MB or smaller."
        : "Invalid hero image upload. Provide one desktop image and at most one mobile image."
      return res.status(400).json({ message })
    }
    if (error.message === "Hero files must be JPEG, PNG, or WebP images") {
      return res.status(400).json({ message: error.message })
    }

    console.error("Hero image upload processing failed", error.code || error.name)
    return res.status(500).json({ message: "Unable to process the hero image." })
  })
}

export default uploadHeroImage
