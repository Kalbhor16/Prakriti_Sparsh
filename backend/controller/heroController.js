import mongoose from "mongoose"
import fs from "fs/promises"
import HeroSlide from "../model/heroSlideModel.js"
import Product from "../model/productModel.js"
import Order from "../model/orderModel.js"
import {
  deleteHeroImageFromCloudinary,
  uploadHeroImageOnCloudinary,
} from "../config/cloudinary.js"

const getUploadedFiles = (req) => Object.values(req.files || {}).flat()

const deleteTemporaryUploads = async (req) => {
  await Promise.all(getUploadedFiles(req).map(async (file) => {
    try {
      await fs.unlink(file.path)
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Failed to remove temporary hero image", error.code || error.name)
      }
    }
  }))
}

const validateSlideFields = (body) => {
  const fields = {
    title: { max: 120, fallback: "" },
    subtitle: { max: 240, fallback: "" },
    buttonText: { max: 40, fallback: "Shop Now" },
    buttonLink: { max: 500, fallback: "/collection" },
  }
  const values = {}

  for (const [field, { max, fallback }] of Object.entries(fields)) {
    const value = body[field] === undefined ? fallback : body[field]
    if (typeof value !== "string" || value.trim().length > max) {
      return { error: `${field} must be text with no more than ${max} characters.` }
    }
    values[field] = value.trim()
  }

  const isSitePath = values.buttonLink.startsWith("/") &&
    !values.buttonLink.startsWith("//") &&
    !values.buttonLink.includes("\\") &&
    !/[\u0000-\u001f\u007f]/.test(values.buttonLink)
  const isHttpsUrl = /^https:\/\/[^\s]+$/i.test(values.buttonLink)
  if (values.buttonLink && !isSitePath && !isHttpsUrl) {
    return { error: "Button link must be a site path or an HTTPS URL." }
  }

  let displayOrder = body.displayOrder
  if (displayOrder === undefined || displayOrder === "") {
    displayOrder = 0
  } else {
    displayOrder = Number(displayOrder)
  }
  if (!Number.isSafeInteger(displayOrder) || displayOrder < 0) {
    return { error: "Display order must be a non-negative whole number." }
  }

  return { values: { ...values, displayOrder } }
}

const deleteIfUnreferenced = async (publicId, imageUrl, excludeId) => {
  if (!publicId || !publicId.startsWith("prakriti-sparsh/hero-section/")) return
  const referenceQuery = { $or: [{ publicId }, { mobilePublicId: publicId }] }
  if (excludeId) referenceQuery._id = { $ne: excludeId }
  if (await HeroSlide.exists(referenceQuery)) return
  const productImageFields = ["image1", "image2", "image3", "image4"]
  if (await Product.exists({ $or: productImageFields.map((field) => ({ [field]: imageUrl })) })) return
  if (await Order.exists({ $or: [
    { "items.image1": imageUrl },
    { "items.image2": imageUrl },
    { "items.image3": imageUrl },
    { "items.image4": imageUrl },
  ] })) return
  await deleteHeroImageFromCloudinary(publicId)
}

const cleanupNewImages = async (images) => {
  await Promise.all(images.map(async (image) => {
    if (!image) return
    try {
      await deleteIfUnreferenced(image.publicId, image.url)
    } catch (error) {
      console.error("Failed to clean up an unused hero image", {
        name: error.name,
        message: error.message,
      })
    }
  }))
}

const sendCloudinaryError = (res, error) => {
  if (error.name === "CloudinaryConfigurationError") {
    return res.status(500).json({ message: "Image storage is not configured on the server." })
  }
  if (error.name === "CloudinaryUploadError") {
    const status = error.cause?.http_code
    const detail = Number.isInteger(status) ? ` (Cloudinary HTTP ${status})` : ""
    return res.status(502).json({
      message: `Cloudinary could not upload the hero image${detail}. Check the backend Cloudinary configuration and account permissions.`,
    })
  }
  return null
}

export const listHeroSlides = async (req, res) => {
  try {
    const slides = await HeroSlide.find().sort({ displayOrder: 1, _id: 1 }).lean()
    return res.status(200).json(slides)
  } catch (error) {
    console.error("List hero slides failed", { name: error.name, code: error.code })
    return res.status(500).json({ message: "Unable to load hero slides." })
  }
}

export const createHeroSlide = async (req, res) => {
  const files = req.files || {}
  const desktopFile = files.image?.[0]
  const mobileFile = files.mobileImage?.[0]
  let uploadedImages = []
  let stage = "validation"
  try {
    const validation = validateSlideFields(req.body)
    if (validation.error) {
      return res.status(400).json({ message: validation.error })
    }
    if (!desktopFile) {
      return res.status(400).json({ message: "Please select a hero image." })
    }

    stage = "Cloudinary upload"
    const desktopImage = await uploadHeroImageOnCloudinary(desktopFile.path)
    uploadedImages.push(desktopImage)
    let mobileImage
    if (mobileFile) {
      mobileImage = await uploadHeroImageOnCloudinary(mobileFile.path)
      uploadedImages.push(mobileImage)
    }
    stage = "MongoDB save"
    const slide = await HeroSlide.create({
      ...validation.values,
      imageUrl: desktopImage.url,
      publicId: desktopImage.publicId,
      imageWidth: desktopImage.width,
      imageHeight: desktopImage.height,
      ...(mobileImage && {
        mobileImageUrl: mobileImage.url,
        mobilePublicId: mobileImage.publicId,
        mobileImageWidth: mobileImage.width,
        mobileImageHeight: mobileImage.height,
      }),
    })
    uploadedImages = []
    return res.status(201).json({ message: "Hero slide created.", slide })
  } catch (error) {
    const response = sendCloudinaryError(res, error)
    if (response) return response
    console.error("Create hero slide failed", {
      stage,
      name: error.name,
      code: error.code,
      causeName: error.cause?.name,
      causeCode: error.cause?.code || error.cause?.http_code,
    })
    if (error.name === "ValidationError") {
      const details = Object.values(error.errors || {}).map((item) => item.message).join(" ")
      return res.status(400).json({ message: `Hero slide validation failed. ${details}`.trim() })
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: "A hero slide with this image is already saved." })
    }
    if (["MongoServerSelectionError", "MongoNetworkError", "MongoNetworkTimeoutError"].includes(error.name)) {
      return res.status(503).json({ message: "MongoDB is currently unavailable. The hero slide was not saved." })
    }
    return res.status(500).json({
      message: `Unable to create the hero slide during ${stage.toLowerCase()}. Check the backend logs for details.`,
    })
  } finally {
    await deleteTemporaryUploads(req)
    await cleanupNewImages(uploadedImages)
  }
}

export const updateHeroSlide = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    await deleteTemporaryUploads(req)
    return res.status(400).json({ message: "Invalid hero slide ID." })
  }

  const files = req.files || {}
  const desktopFile = files.image?.[0]
  const mobileFile = files.mobileImage?.[0]
  let uploadedImages = []
  try {
    const validation = validateSlideFields(req.body)
    if (validation.error) {
      return res.status(400).json({ message: validation.error })
    }

    const slide = await HeroSlide.findById(req.params.id)
    if (!slide) return res.status(404).json({ message: "Hero slide not found." })

    const previousImages = []
    if (desktopFile) previousImages.push({ publicId: slide.publicId, url: slide.imageUrl })
    if (mobileFile || req.body.removeMobileImage === "true") {
      previousImages.push({ publicId: slide.mobilePublicId, url: slide.mobileImageUrl })
    }
    const desktopImage = desktopFile
      ? await uploadHeroImageOnCloudinary(desktopFile.path)
      : null
    if (desktopImage) uploadedImages.push(desktopImage)
    const mobileImage = mobileFile
      ? await uploadHeroImageOnCloudinary(mobileFile.path)
      : null
    if (mobileImage) uploadedImages.push(mobileImage)
    Object.assign(slide, validation.values)
    if (desktopImage) {
      slide.imageUrl = desktopImage.url
      slide.publicId = desktopImage.publicId
      slide.imageWidth = desktopImage.width
      slide.imageHeight = desktopImage.height
    }
    if (mobileImage) {
      slide.mobileImageUrl = mobileImage.url
      slide.mobilePublicId = mobileImage.publicId
      slide.mobileImageWidth = mobileImage.width
      slide.mobileImageHeight = mobileImage.height
    } else if (req.body.removeMobileImage === "true") {
      slide.mobileImageUrl = ""
      slide.mobilePublicId = ""
      slide.mobileImageWidth = undefined
      slide.mobileImageHeight = undefined
    }
    await slide.save()

    const savedSlide = slide.toObject()
    const result = { message: "Hero slide updated.", slide: savedSlide }
    for (const previousImage of previousImages) {
      try {
        await deleteIfUnreferenced(previousImage.publicId, previousImage.url, slide._id)
      } catch (error) {
        console.error("Failed to remove the replaced hero image", {
          name: error.name,
          message: error.message,
        })
        result.warning = "The slide was saved, but a previous image could not be removed from Cloudinary."
      }
    }
    uploadedImages = []
    return res.status(200).json(result)
  } catch (error) {
    const response = sendCloudinaryError(res, error)
    if (response) return response
    console.error("Update hero slide failed", { name: error.name, code: error.code })
    return res.status(500).json({ message: "Unable to update the hero slide." })
  } finally {
    await deleteTemporaryUploads(req)
    await cleanupNewImages(uploadedImages)
  }
}

export const reorderHeroSlides = async (req, res) => {
  const { slides } = req.body
  if (!Array.isArray(slides) || slides.some((item) =>
    !item || typeof item.id !== "string" ||
    !mongoose.isValidObjectId(item.id) ||
    !Number.isSafeInteger(item.displayOrder) ||
    item.displayOrder < 0
  )) {
    return res.status(400).json({ message: "Provide slide IDs and non-negative whole-number display orders." })
  }
  const ids = slides.map((item) => item.id)
  const orders = slides.map((item) => item.displayOrder)
  if (new Set(ids).size !== ids.length || new Set(orders).size !== orders.length) {
    return res.status(400).json({ message: "Slide IDs and display orders must be unique." })
  }

  try {
    const currentSlides = await HeroSlide.find().select("_id").lean()
    if (currentSlides.length !== slides.length ||
        currentSlides.some((slide) => !ids.includes(String(slide._id)))) {
      return res.status(409).json({ message: "The slide list changed. Reload and try again." })
    }

    await HeroSlide.bulkWrite(slides.map(({ id, displayOrder }) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { displayOrder } },
      },
    })))
    const updatedSlides = await HeroSlide.find().sort({ displayOrder: 1, _id: 1 }).lean()
    return res.status(200).json({ message: "Hero slide order saved.", slides: updatedSlides })
  } catch (error) {
    console.error("Reorder hero slides failed", { name: error.name, code: error.code })
    return res.status(500).json({ message: "Unable to reorder hero slides." })
  }
}

export const deleteHeroSlide = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid hero slide ID." })
  }

  try {
    const slide = await HeroSlide.findByIdAndDelete(req.params.id)
    if (!slide) return res.status(404).json({ message: "Hero slide not found." })

    const result = { message: "Hero slide deleted." }
    for (const image of [
      { publicId: slide.publicId, url: slide.imageUrl },
      { publicId: slide.mobilePublicId, url: slide.mobileImageUrl },
    ]) {
      try {
        await deleteIfUnreferenced(image.publicId, image.url, slide._id)
      } catch (error) {
        console.error("Failed to remove the deleted hero image", {
          name: error.name,
          message: error.message,
        })
        result.warning = "The slide was deleted, but an image could not be removed from Cloudinary."
      }
    }
    return res.status(200).json(result)
  } catch (error) {
    console.error("Delete hero slide failed", { name: error.name, code: error.code })
    return res.status(500).json({ message: "Unable to delete the hero slide." })
  }
}
