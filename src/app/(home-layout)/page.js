"use client";
import Banner from "@/components/HomeComponent/Banner";
import CategoryWiseProduct from "@/components/HomeComponent/CategoryWiseProduct";
import Products from "@/components/HomeComponent/Products";
import pushToDataLayer from "@/utils/pushDatalayer";
import React, { useEffect } from "react";

const Page = () => {

  return (
    <div className="">
      <Banner />
      <CategoryWiseProduct />
      <Products isTrendingProduct={true} />
    </div>
  );
};

export default Page;
