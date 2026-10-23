import { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import axios from "axios";
import { authDataContext } from "../context/AuthContext";

const fallbackSlides = [
  {
    image: null,
    title: "Discover natural wellness",
    subtitle: "Explore thoughtfully selected Ayurvedic essentials.",
    buttonText: "Shop Now",
    buttonLink: "/collection",
  },
];

const heroImageWidths = [320, 480, 640, 768, 960, 1200, 1440, 1600, 1920];

const getOptimizedHeroImageUrl = (imageUrl, width) => {
  try {
    const url = new URL(imageUrl);
    if (url.hostname !== "res.cloudinary.com" ||
        !url.pathname.includes("/image/upload/")) {
      return imageUrl;
    }

    url.pathname = url.pathname.replace(
      "/image/upload/",
      `/image/upload/f_auto,q_auto,c_limit,w_${width}/`
    );
    return url.toString();
  } catch {
    return imageUrl;
  }
};

const getHeroImageWidths = (sourceWidth) => {
  const maxWidth = Number.isSafeInteger(sourceWidth) && sourceWidth > 0
    ? sourceWidth
    : 1920;
  const widths = heroImageWidths.filter((width) => width < maxWidth);
  widths.push(maxWidth);
  return widths;
};

const getHeroImageSrcSet = (imageUrl, sourceWidth) => getHeroImageWidths(sourceWidth)
  .map((width) => `${getOptimizedHeroImageUrl(imageUrl, width)} ${width}w`)
  .join(", ");

function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedImages, setFailedImages] = useState([]);
  const [slides, setSlides] = useState(fallbackSlides);
  const slidesRef = useRef(fallbackSlides);
  const activeSlideRef = useRef(0);
  const { serverUrl } = useContext(authDataContext);
  const navigate = useNavigate();
  const slide = slides[activeSlide];

  useEffect(() => {
    let isCurrent = true;
    const loadSlides = async () => {
      let nextSlides = fallbackSlides;
      const endpoint = `${serverUrl}/api/hero`;
      try {
        const { data } = await axios.get(endpoint);
        if (!Array.isArray(data)) {
          console.error("[Hero] The managed slides endpoint returned an invalid response.", {
            endpoint,
            response: data,
          });
          throw new Error("Expected the Hero API to return an array of slides.");
        }
        const managedSlides = data
          .filter((item) => typeof item.imageUrl === "string" && item.imageUrl.startsWith("https://"))
          .map((item) => ({
            id: item._id,
            image: item.imageUrl,
            imageWidth: item.imageWidth,
            mobileImage: item.mobileImageUrl || item.imageUrl,
            mobileImageWidth: item.mobileImageUrl
              ? item.mobileImageWidth
              : item.imageWidth,
            title: item.title || "",
            subtitle: item.subtitle || "",
            buttonText: item.buttonText || "Shop Now",
            buttonLink: item.buttonLink || "/collection",
          }));
        if (managedSlides.length !== data.length) {
          console.warn("[Hero] Some managed slides were skipped because they have no valid HTTPS imageUrl.", {
            endpoint,
            received: data.length,
            rendered: managedSlides.length,
          });
        }
        nextSlides = managedSlides.length ? managedSlides : fallbackSlides;
      } catch (error) {
        console.error("[Hero] Failed to load managed slides; displaying the fallback Hero.", {
          endpoint,
          status: error.response?.status,
          response: error.response?.data,
          message: error.message,
          error,
        });
        nextSlides = fallbackSlides;
      }

      if (!isCurrent) return;
      const activeImage = slidesRef.current[activeSlideRef.current]?.image;
      const retainedIndex = nextSlides.findIndex((item) => item.image === activeImage);
      const nextIndex = retainedIndex >= 0
        ? retainedIndex
        : Math.min(activeSlideRef.current, nextSlides.length - 1);
      slidesRef.current = nextSlides;
      activeSlideRef.current = nextIndex;
      setSlides(nextSlides);
      setActiveSlide(nextIndex);
      setFailedImages([]);
    };

    const handleFocus = () => loadSlides();
    loadSlides();
    const interval = window.setInterval(loadSlides, 30000);
    window.addEventListener("focus", handleFocus);

    return () => {
      isCurrent = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [serverUrl]);

  useEffect(() => {
    if (isPaused) return undefined;

    const interval = window.setInterval(() => {
      setActiveSlide((current) => {
        const next = (current + 1) % slides.length;
        activeSlideRef.current = next;
        return next;
      });
    }, 4000);

    return () => window.clearInterval(interval);
  }, [isPaused, slides.length]);

  const showSlide = (index) => {
    const next = (index + slides.length) % slides.length;
    activeSlideRef.current = next;
    setActiveSlide(next);
  };
  const markImageFailed = (image) => {
    setFailedImages((current) => current.includes(image) ? current : [...current, image]);
  };
  const handleButtonClick = (event) => {
    if (slide.buttonLink?.startsWith("/") && !slide.buttonLink.startsWith("//")) {
      event.preventDefault();
      navigate(slide.buttonLink);
    }
  };
  const imageFailed = failedImages.includes(slide.image);
  const mobileImageFailed = slide.mobileImage !== slide.image &&
    failedImages.includes(slide.mobileImage);
  const showFallbackFrame = !slide.image || imageFailed;

  return (
    <section
      aria-label="Featured wellness banners"
      aria-roledescription="carousel"
      className={`relative w-full max-w-none overflow-hidden bg-[#E8F0E3] ${showFallbackFrame ? "aspect-[4/3] min-h-[300px] max-h-[500px] sm:aspect-[16/8] md:aspect-[16/7]" : ""}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {imageFailed ? (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-[#406F3A]"
        >
          Featured banner is temporarily unavailable. Please try another slide.
        </div>
      ) : slide.image ? (
        <picture className="block w-full">
          {!mobileImageFailed && slide.mobileImage && (
            <source
              media="(max-width: 639px)"
              srcSet={getHeroImageSrcSet(slide.mobileImage, slide.mobileImageWidth)}
              sizes="100vw"
            />
          )}
          <img
            key={slide.image}
            src={getOptimizedHeroImageUrl(slide.image, 960)}
            srcSet={getHeroImageSrcSet(slide.image, slide.imageWidth)}
            sizes="100vw"
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            onError={() => markImageFailed(
              !mobileImageFailed &&
                slide.mobileImage !== slide.image &&
                window.matchMedia("(max-width: 639px)").matches
                ? slide.mobileImage
                : slide.image
            )}
            className="animate-hero-image-in block h-auto w-full max-w-none object-contain object-center"
          />
        </picture>
      ) : null}
      {(slide.title || slide.subtitle) && (
        <div className={`absolute left-4 top-5 z-10 max-w-[80%] sm:left-6 sm:top-8 ${slide.image ? "text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.8)]" : "text-[#20351E]"}`}>
          {slide.title && <h2 className="text-2xl font-semibold sm:text-3xl">{slide.title}</h2>}
          {slide.subtitle && <p className="mt-1 text-sm sm:text-base">{slide.subtitle}</p>}
        </div>
      )}
      <a
        href={slide.buttonLink || "/collection"}
        onClick={handleButtonClick}
        className="absolute bottom-4 left-4 z-10 inline-flex min-h-11 items-center justify-center rounded-full bg-[#406F3A] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#31572D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:bottom-6 sm:left-6"
      >
        {slide.buttonText || "Shop Now"}
      </a>
      {slides.length > 1 && <div className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5 sm:bottom-6 sm:right-6">
        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => showSlide(activeSlide - 1)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#20351E] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <FiChevronLeft aria-hidden="true" size={21} />
        </button>
        <div className="flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-2">
          {slides.map((item, index) => (
            <button
              key={item.image}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              aria-current={activeSlide === index ? "true" : undefined}
              onClick={() => showSlide(index)}
              className={`h-2 rounded-full transition-all ${activeSlide === index ? "w-5 bg-[#406F3A]" : "w-2 bg-[#A8B7A3] hover:bg-[#71866B]"}`}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => showSlide(activeSlide + 1)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#20351E] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <FiChevronRight aria-hidden="true" size={21} />
        </button>
      </div>}
    </section>
  );
}

export default Hero