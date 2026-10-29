import getMedia from "@/utils/getMedia";
import pushToDataLayer from "@/utils/pushDatalayer";
import { isProductOutOfStock } from "@/utils/stock";
import { Skeleton } from "antd";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const ProductCard = ({ item }) => {
  const getPercentOff = (price, discount) => {
    return Math.round((discount / price) * 100);
  };

  const clickProduct = () => {
    pushToDataLayer({
      event: "select_item",
      ecommerce: {
        items: [
          {
            item_id: item?._id, // Product ID
            item_name: item?.title, // Product Name
            price: item?.price, // Product Price
          },
        ],
      },
    });
  };

  return (
    <Link
      onClick={clickProduct}
      href={`/product/${item?._id}`}
      className="w-full relative "
    >
      <div className="aspect-square relative border border-gray-100 overflow-hidden rounded-2xl">
        <Image
          width={300}
          height={0}
          className="absolute top-0 left-0 hover:scale-150 duration-1000 ease-in-out cursor-pointer w-full h-full object-cover z-30"
          src={getMedia(item?.media?.name)}
          alt={item.title}
        />
        <Skeleton.Image
          className="!w-full !h-full absolute top-0 left-0 z-20"
          active={true}
        />
        {isProductOutOfStock(item) && (
          <span className="absolute bottom-2 left-2 z-40 bg-red-600 text-white text-xs font-semibold px-2 py-0.5 rounded">
            Stock Out
          </span>
        )}
      </div>
      <p className=" pt-2 pb-1 truncate ">{item?.title}</p>
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-medium text-cyan-800">
          ৳{item?.price - item?.discount}
        </p>
        {item?.discount > 0 && (
          <p className=" text-gray-500 line-through">৳{item?.price}</p>
        )}
        {item?.discount > 0 && (
          <p className=" bg-cyan-700 text-white font-medium rounded absolute top-2 right-3 px-1.5 text-sm z-40 ">
            {getPercentOff(item?.price, item?.discount)}% off
          </p>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
