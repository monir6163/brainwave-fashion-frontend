"use client";
import Lottie from "lottie-react";
import React, { useEffect } from "react";
import animationData from "../../../animation/Animation - 1749891544252.json";
import Link from "next/link";
import { clearCart } from "@/utils/cart";
import { useAppDispatch } from "@/redux/hooks";

const Page = () => {
  const dispatch = useAppDispatch();
  useEffect(() => {
    clearCart(dispatch);
  }, []);
  return (
    <div className="p-2 bg-white md:p-3 border w-full overflow-hidden rounded-sm border-gray-200 flex justify-center items-center min-h-[calc(100vh-100px)]">
      <div className="flex flex-col items-center">
        <Lottie
          animationData={animationData}
          loop={true}
          className="w-[100px] md:w-[200px] mx-auto"
        />
        <h1 className="text-center text-green-500 font-semibold text-xl md:text-3xl">
          Order Placed Successfully!
        </h1>
        <Link
          href={"/"}
          className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium mt-5"
        >
          Go to Home
        </Link>
      </div>
    </div>
  );
};

export default Page;
