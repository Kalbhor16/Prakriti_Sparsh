import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";
import { randomUUID } from "crypto";
import dotenv from "dotenv";
dotenv.config();
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ensureCloudinaryConfigured = () => {
  if (!process.env.CLOUDINARY_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET) {
    const error = new Error("Cloudinary is not configured on the server")
    error.name = "CloudinaryConfigurationError"
    throw error
  }
}

const removeTemporaryFile = async (filePath) => {
  try {
    await fs.unlink(filePath)
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Failed to remove temporary Cloudinary upload", error.code || error.name)
    }
  }
}

const uploadOnCloudinary = async (filePath) => {
  ensureCloudinaryConfigured()

  try {
    const uploadResult = await cloudinary.uploader.upload(filePath);
    return uploadResult.secure_url;
  } catch (error) {
    const uploadError = new Error("Cloudinary image upload failed")
    uploadError.name = "CloudinaryUploadError"
    uploadError.cause = error
    throw uploadError
  } finally {
    await removeTemporaryFile(filePath)
  }
};

export const uploadHeroImageOnCloudinary = async (filePath) => {
  ensureCloudinaryConfigured()

  try {
    const uploadResult = await cloudinary.uploader.upload(filePath, {
      folder: "prakriti-sparsh/hero-section",
      public_id: randomUUID(),
      overwrite: false,
      allowed_formats: ["jpg", "jpeg", "png", "webp"],
    })
    return {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      width: uploadResult.width,
      height: uploadResult.height,
    }
  } catch (error) {
    const uploadError = new Error("Cloudinary hero image upload failed")
    uploadError.name = "CloudinaryUploadError"
    uploadError.cause = error
    throw uploadError
  } finally {
    await removeTemporaryFile(filePath)
  }
}

export const deleteHeroImageFromCloudinary = async (publicId) => {
  ensureCloudinaryConfigured()
  if (typeof publicId !== "string" ||
      !publicId.startsWith("prakriti-sparsh/hero-section/")) {
    throw new Error("Refusing to delete a Cloudinary asset outside the hero folder")
  }

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  })
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error(`Cloudinary did not delete the hero asset (${result.result})`)
  }
}

export default uploadOnCloudinary;