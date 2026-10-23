import express from "express"
import {
  createHeroSlide,
  deleteHeroSlide,
  listHeroSlides,
  reorderHeroSlides,
  updateHeroSlide,
} from "../controller/heroController.js"
import adminAuth from "../middleware/adminAuth.js"
import uploadHeroImage from "../middleware/heroUpload.js"

const heroRoutes = express.Router()

heroRoutes.get("/", listHeroSlides)
heroRoutes.get("/admin", adminAuth, listHeroSlides)
heroRoutes.post("/", adminAuth, uploadHeroImage, createHeroSlide)
heroRoutes.put("/reorder", adminAuth, reorderHeroSlides)
heroRoutes.put("/:id", adminAuth, uploadHeroImage, updateHeroSlide)
heroRoutes.delete("/:id", adminAuth, deleteHeroSlide)

export default heroRoutes
