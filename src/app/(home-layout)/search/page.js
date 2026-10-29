"use client";
import Products from "@/components/HomeComponent/Products";
import React, { useEffect, useState } from "react";

const Page = () => {
  return (
    <div>
      <Products isSearchPage={true} />
    </div>
  );
};

export default Page;
