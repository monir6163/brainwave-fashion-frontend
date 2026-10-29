"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Autoplay, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import img3 from "../../../public/banner/Untitled-3-Recovered.jpg";
import img1 from "../../../public/banner/Untitled-3.jpg";
import img4 from "../../../public/banner/arrival.jpg";
import img2 from "../../../public/banner/banner.jpg";
import CountdownOfferBanner from "./CountdownOfferBanner";

const Banner = () => {
  const swiperRef = useRef(null);
  const [offer, setOffer] = useState();
  const router = useRouter();

  const settings = {
    slidesPerView: 1,
    spaceBetween: 10,
    modules: [Autoplay, Pagination],
    autoplay: {
      delay: 4000, // 5 seconds delay
      disableOnInteraction: false,
    },
    loop: true,
    // breakpoints: {
    //     600: {
    //         slidesPerView: 1.2,
    //         spaceBetween: 20,
    //     },
    // },

    speed: 600,
  };

  const images = [img1, img2, img3, img4];

  useEffect(() => {
    async function fetchOffer() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BASE_URL}/offercountdown`,
        );
        if (!response.ok) {
          throw new Error("Failed to fetch offer");
        }
        const data = await response.json();
        setOffer(data?.data || null);
      } catch (error) {
        console.error("Error fetching offer:", error);
      }
    }

    fetchOffer();
  }, []);

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="col-span-1 md:col-span-7">
        <CountdownOfferBanner offer={offer} />
        <Swiper
          //   onClick={() => router.push("/search")}
          className=" cursor-pointer w-full"
          ref={swiperRef}
          {...settings}
        >
          {images.map((image, index) => (
            <SwiperSlide key={index} className="">
              <div className="relative w-full h-full">
                <Image
                  priority
                  src={image}
                  className="w-full h-full object-cover rounded-lg"
                  alt="Picture of the author"
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </div>
  );
};

export default Banner;
