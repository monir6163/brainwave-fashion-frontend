"use client";

import React, { useEffect, useState } from "react";
import { FaTruck, FaTruckFast } from "react-icons/fa6";
import OrderDetails from "./OrderDetails";
import ModalPage from "@/modal/Modal";
import {
  useAutoLoginQuery,
  useGetOrderByPhoneQuery,
} from "@/redux/api/privateQuery";
import dayjs from "dayjs";

const TrackOrderClient = () => {
  const [phone, setPhone] = useState("");
  const { data: userInfo } = useAutoLoginQuery();
  const { data } = useGetOrderByPhoneQuery(userInfo?.email, {
    skip: !userInfo?.email,
  });
  const [content, setContent] = useState(null);

  const clickViewDetails = (order) => {
    setContent(
      React.cloneElement(<OrderDetails data={order} />, { key: Date.now() })
    );
  };

  const trackOrder = (order) => {
    window.open(`https://steadfast.com.bd/t/${order.tracking_id}`);
  };

  return (
    <div className="p-2 bg-white  md:p-3 border w-full overflow-hidden   border-gray-200 rounded">
      <div className="space-y-4">
        {data?.orders?.map((order, i) => (
          <div
            key={i}
            className="p-4 md:p-6 bg-gray-100 border border-gray-300 rounded-md flex justify-between md:items-center flex-col md:flex-row shadow"
          >
            <div>
              <p className="font-semibold"> Invoice No: {order.invoice}</p>
              <p className="">
                {" "}
                Date: {dayjs(order?.createdAt).format("MMMM Do YYYY")}
              </p>
              <p className=""> Total: {order?.total}</p>
              <p className="">
                {" "}
                Status:{" "}
                <span className="text-cyan-700 font-bold">{order?.status}</span>
              </p>
            </div>
            <div className="flex gap-3 mt-3 md:mt-0 flex-row md:flex-col">
              <button
                onClick={() => clickViewDetails(order)}
                className="bg-cyan-700 text-white px-3 py-1 rounded"
              >
                View Details
              </button>
              {order?.tracking_id && (
                <button
                  onClick={() => trackOrder(order)}
                  className="bg-transparent text-cyan-700 border border-cyan-700 px-3 py-1 rounded"
                >
                  Track Order
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <ModalPage content={content} setContent={setContent} />
    </div>
  );
};

export default TrackOrderClient;
