import getMedia from "@/utils/getMedia";
import { Image } from "antd";
import React from "react";
import dayjs from "dayjs";

const OrderDetails = ({ data }) => {
  console.log(data);
  return (
    <div className="w-full md:w-[400px]">
      <div className="md:text-xl">
        <p className="font-semibold"> Invoice No: {data.invoice}</p>
        <p className="md:text-lg">
          {" "}
          Date: {dayjs(data?.createdAt).format("MMMM Do YYYY")}
        </p>
        <p className="md:text-lg"> Name: {data?.name}</p>
        <p className="md:text-lg"> Phone: {data?.phone}</p>
        <p className="md:text-lg">
          {" "}
          Address:{" "}
          {`${data?.address}, ${data?.subDistrict}, ${data?.district} `}
        </p>
        <p className="md:text-lg"> Delivery Charge: {data?.deliveryCharge}</p>
        <p className="md:text-lg"> Total: {data?.total}</p>
        <p className="md:text-lg">
          {" "}
          Status: <span className="text-cyan-700 font-bold">{data?.status}</span>
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4">
          {data?.orderProduct?.map((product, i) => (
            <div key={i} className="flex items-center gap-2">
              <div  className="!w-10 !h-10 md:!w-16 md:!h-16 rounded">
              <Image
                className="absolute top-0 left-0 w-full h-full object-cover rounded"
                alt=""
                src={getMedia(product?.product?.media?.[0]?.name)}
              />

              </div>
              <div className="flex-1/2">
                <p className="md:text-lg">{product?.product?.title}</p>
                <p className="md:text-lg">Qty: {product?.quantity}</p>
                <p className="md:text-lg">Price: {product?.product?.price - product?.product?.discount}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
