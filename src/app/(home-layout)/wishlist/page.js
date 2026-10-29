"use client";

import ProductCard from "@/components/HomeComponent/ProductCard";
import {
  useAutoLoginQuery,
  useFevProductQuery,
} from "@/redux/api/privateQuery";
import { Skeleton } from "antd";
import animationData from "@/animation/Animation - 1749304658870.json";
import Lottie from "lottie-react";

const Page = () => {
  const { data } = useAutoLoginQuery();
  const { data: fav, isLoading } = useFevProductQuery();
  return (
    <div className="p-2 bg-white md:p-3 border w-full overflow-hidden rounded-sm  border-gray-200">
      <h1 className="text-lg md:text-xl font-semibold mb-3">
        💖 My Favourite Product
      </h1>
      <div className="grid grid-cols-2 gap-3 md:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 ">
        {fav?.products?.map((item, key) => (
          <div key={key} className="w-full">
            <ProductCard item={item} />
          </div>
        ))}

        {isLoading &&
          [...Array(12)].map((_, i) => (
            <Skeleton.Image
              key={i}
              active
              shape="square"
              style={{ width: "100%", height: "200px" }}
            />
          ))}
      </div>
      {!isLoading && (fav?.products?.length < 1 || !fav) && (
        <div className="">
          <Lottie
            animationData={animationData}
            loop={true}
            className="w-[100px] md:w-[300px] mx-auto"
          />
          <h1 className="text-center text-gray-500 font-semibold">
            No Favourite Product Found
          </h1>
        </div>
      )}
    </div>
  );
};

export default Page;
