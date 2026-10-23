import mongoose from "mongoose"

const heroSlideSchema = new mongoose.Schema({
  imageUrl: {
    type: String,
    required: true,
    trim: true,
  },
  publicId: {
    type: String,
    required: true,
    trim: true,
    unique: true,
  },
  imageWidth: {
    type: Number,
    min: 1,
  },
  imageHeight: {
    type: Number,
    min: 1,
  },
  mobileImageUrl: {
    type: String,
    trim: true,
    default: "",
  },
  mobilePublicId: {
    type: String,
    trim: true,
    default: "",
  },
  mobileImageWidth: {
    type: Number,
    min: 1,
  },
  mobileImageHeight: {
    type: Number,
    min: 1,
  },
  title: {
    type: String,
    trim: true,
    maxlength: 120,
    default: "",
  },
  subtitle: {
    type: String,
    trim: true,
    maxlength: 240,
    default: "",
  },
  buttonText: {
    type: String,
    trim: true,
    maxlength: 40,
    default: "Shop Now",
  },
  buttonLink: {
    type: String,
    trim: true,
    maxlength: 500,
    default: "/collection",
  },
  displayOrder: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
  },
}, { timestamps: true })

heroSlideSchema.index({ displayOrder: 1, _id: 1 })

const HeroSlide = mongoose.model("HeroSlide", heroSlideSchema)

export default HeroSlide
