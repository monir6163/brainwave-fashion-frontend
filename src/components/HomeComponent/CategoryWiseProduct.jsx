"use client";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { Pagination, Autoplay } from "swiper/modules";
import {
  useGetCategoryListQuery,
  useSearchProductQuery,
} from "@/redux/api/privateQuery";
import getMedia from "@/utils/getMedia";
import Image from "next/image";
import ProductCard from "./ProductCard";
import { Skeleton } from "antd";

const CategoryWiseProduct = () => {
  const swiperRef = useRef(null);
  const router = useRouter();
  const {
    data,
    isLoading: categoryLoading,
    isFetching: categoryFetching,
  } = useGetCategoryListQuery();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const {
    data: products,
    isLoading: productLoading,
    isFetching: productFetching,
  } = useSearchProductQuery(
    {
      params: `category=${selectedCategory}`,
    },
    {
      skip: !selectedCategory,
    }
  );

  const settings = {
    slidesPerView: "auto",
    spaceBetween: 10,
    modules: [Pagination],
    speed: 600,
  };

  const settings2 = {
    slidesPerView: "auto",
    spaceBetween: 10,
    modules: [Autoplay, Pagination],
    autoplay: {
      delay: 5000,
      disableOnInteraction: false,
    },
    loop: true,
    speed: 600,
    breakpoints: {
      0: {
        slidesPerView: 2.3,
      },
      768: {
        slidesPerView: "auto",
      },
    },
  };

  // useEffect(() => {
  //   if (data?.category?.length > 0) {
  //     setSelectedCategory(data.category[0]._id);
  //   }
  // }, [data]);

  return (
    <div className="p-2 bg-white md:p-3 border w-full overflow-hidden rounded-sm mt-2 md:mt-3 border-gray-200 mb-2 md:mb-3">
      {/* Category List */}

      {categoryLoading && (
        <div className="">
          <Skeleton.Node active className=" !h-4" />
          <Skeleton.Node active className=" !h-4 !w-[90%]" />
          <Skeleton.Node active className=" !h-4 !w-[80%]" />
        </div>
      )}

      <Swiper className="w-full overflow-hidden" ref={swiperRef} {...settings}>
        {data?.category?.map((item, key) => (
          <SwiperSlide key={key} className="!w-auto">
            <div
              onClick={() => setSelectedCategory(item._id)}
              className={`flex items-center gap-2 p-2 py-1 md:p-3 rounded-lg md:rounded-xl w-fit cursor-pointer ${
                selectedCategory === item._id
                  ? "bg-cyan-700 text-white border border-cyan-700"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              <Image
                width={24}
                height={24}
                className="w-6 h-6 object-contain"
                src={getMedia(item?.avatar)}
                alt={item.name}
              />
              <p className="text-xs md:text-sm whitespace-nowrap">
                {item.name}
              </p>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      {selectedCategory && (
        <div className="grid grid-cols-2 gap-3 md:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 mt-3 ">
          {products?.products.map((item, key) => (
            <div key={key} className="w-full">
              <ProductCard item={item} />
            </div>
          ))}

          {productLoading ||
            (productFetching &&
              [...Array(6)].map((_, i) => (
                <Skeleton.Image
                  key={i}
                  active
                  shape="square"
                  style={{ width: "100%", height: "200px" }}
                />
              )))}
        </div>
      )}

      {/* Product List */}
      {/* <Swiper
        className="w-full overflow-hidden mt-3"
        ref={swiperRef}
        {...settings2}
      >
        {productLoading || productFetching
          ? [...Array(6)].map((_, index) => (
              <SwiperSlide key={index} className="w-full md:!w-[250px]">
                <div className="">
                  <Skeleton.Image active />
                  <Skeleton.Node active className="mt-1 !h-3" />
                  <Skeleton.Node active className="mt-1 !h-3" />
                  <Skeleton.Node active className="mt-1 !h-3" />
                </div>
              </SwiperSlide>
            ))
          : products?.products?.map((item, key) => (
              <SwiperSlide key={key} className="w-full md:!w-[250px]">
                <ProductCard item={item} />
              </SwiperSlide>
            ))}
      </Swiper> */}
    </div>
  );
};

export default CategoryWiseProduct;
