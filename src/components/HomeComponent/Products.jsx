"use client";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useRef, useState } from "react";
import getMedia from "@/utils/getMedia";
import ProductCard from "./ProductCard";
import { Skeleton } from "antd";
import { useSearchProductCustomMutation } from "@/redux/api/privateQuery";
import Lottie from "lottie-react";
import animationData from "@/animation/Animation - 1749304658870.json";
import { useAppSelector } from "@/redux/hooks";
import Image from "next/image";
import ImageCropper from "./ImageCropper";
import ModalPage from "@/modal/Modal";

const Products = ({ isTrendingProduct, isSearchPage }) => {
  const [take, setTake] = useState(18);
  const [data, setData] = useState([]);
  const [fetchProducts] = useSearchProductCustomMutation();
  const [showMore, setShowMore] = useState(false);
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(true);
  const searchFile = useAppSelector((state) => state.searchImage?.image);
  const [content, setContent] = useState(null);

  const fetchData = async (initialFetch = true, skip = 0) => {
    setIsLoading(true);
    const category = searchParams.get("category");
    const sub = searchParams.get("sub");
    const subsub = searchParams.get("subsub");
    const search = searchParams.get("search");
    let query = `take=${searchFile && isSearchPage ? 100 : take}`;
    if (category && isSearchPage) query += `&category=${category}`;
    if (sub) query += `&sub=${sub}`;
    if (subsub && isSearchPage) query += `&subsub=${subsub}`;
    if (search && isSearchPage) query += `&search=${search}`;
    if (skip) query += `&skip=${skip}`;

    const formData = new FormData();
    if (searchFile && isSearchPage) {
      formData.append("file", searchFile);
    }

    try {
      const response = await fetchProducts({
        params: query,
        method: "POST",
        body: formData,
      }).unwrap();

      if (initialFetch) {
        setData(response.products);
      } else {
        setData((prev) => [...prev, ...response.products]);
      }

      setShowMore(response.products.length >= take);
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timeOut = setTimeout(() => {
      setData([]);
      fetchData(true);
    }, 0);
    return () => clearTimeout(timeOut);
  }, [searchParams]);

  const handleScroll = () => {
    if (
      window.innerHeight + window.scrollY + 300 >= document.body.scrollHeight &&
      !isLoading &&
      showMore
    ) {
      fetchData(false, data.length);
    }
  };

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [handleScroll]);

  const getTitle = () => {
    if (searchParams.get("search")) return searchParams.get("search");
    if (searchParams.get("categoryName"))
      return searchParams.get("categoryName");
    return null;
  };

  const clickCrop = () => {
    setContent(
      React.cloneElement(
        <ImageCropper setContent={setContent} imageFile={searchFile} />,
        {
          key: Date.now(),
        }
      )
    );
  };

  return (
    <div className="p-2 bg-white md:p-3 border w-full overflow-hidden rounded-sm  border-gray-200">
      {isTrendingProduct && (
        <h1 className="font-semibold md:text-lg mb-3">
          <span className="text-cyan-700">Trending</span> Products
        </h1>
      )}

      {getTitle() && isSearchPage && (
        <h1 className="font-semibold text-sm md:text-base mb-4 uppercase">
          Showing results for{" "}
          <span className="text-cyan-700">"{getTitle()}"</span>
        </h1>
      )}

      {searchFile && isSearchPage && (
        <div
          onClick={clickCrop}
          className="font-semibold text-sm md:text-base mb-4 flex items-center uppercase"
        >
          Showing results for{" "}
          <div className="inline-block relative overflow-hidden border-gray-100 border rounded-md w-[50px] h-[50px] md:w-[70px] md:h-[70px] ms-1  cursor-pointer">
            <Image
              src={URL.createObjectURL(searchFile)}
              alt="Search Image"
              width={50}
              height={50}
              className="object-cover absolute top-0 left-0 w-full h-full"
            />
            <p className="absolute text-xs text-white bg-black w-full text-center font-normal bottom-0">
              CROP
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 ">
        {data.map((item, key) => (
          <div key={key} className="w-full">
            <ProductCard item={item} />
          </div>
        ))}

        {isLoading &&
          [...Array(take)].map((_, i) => (
            <Skeleton.Image
              key={i}
              active
              shape="square"
              style={{ width: "100%", height: "200px" }}
            />
          ))}
      </div>

      {!isLoading && data?.length === 0 && (
        <div>
          <Lottie
            animationData={animationData}
            loop={true}
            className="w-[100px] md:w-[300px] mx-auto"
          />
          <h1 className="text-center text-gray-500 font-semibold">
            No products found
          </h1>
        </div>
      )}
      <ModalPage content={content} setContent={setContent} />
    </div>
  );
};

function WrapProducts({ isTrendingProduct, isSearchPage }) {
  return (
    <Suspense>
      <Products
        isSearchPage={isSearchPage}
        isTrendingProduct={isTrendingProduct}
      />
    </Suspense>
  );
}

export default WrapProducts;
