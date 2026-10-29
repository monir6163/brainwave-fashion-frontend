"use client";

import ProductCard from "@/components/HomeComponent/ProductCard";
import {
  useAutoLoginQuery,
  useFevProductQuery,
  useGetTransactionQuery,
} from "@/redux/api/privateQuery";
import { Skeleton } from "antd";
import animationData from "@/animation/Animation - 1749304658870.json";
import Lottie from "lottie-react";
import dayjs from "dayjs";

const Page = () => {
  const { data } = useAutoLoginQuery();
  const {
    data: transactionData,
    isLoading,
  } = useGetTransactionQuery(data?.email, {
    skip: !data?.email,
  });
  return (
    <div className="p-2 bg-white md:p-3 border w-full overflow-hidden   border-gray-200">
      <div className="relative overflow-x-auto ">
        <table className="w-full text-sm text-left text-gray-700 bg-white border border-gray-200">
          <thead className="text-xs uppercase bg-gray-100 text-gray-600">
            <tr>
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3">Method</th>
              <th className="px-6 py-3">Amount</th>
            </tr>
          </thead>
          <tbody>
            {transactionData?.map((t, i) => (
              <tr
                key={i}
                className="bg-white border-b border-gray-200 hover:bg-gray-50"
              >
                <th className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                  {dayjs(t.createdAt).format("DD MMMM, YYYY")}
                </th>
                <td className="px-6 py-4">{t?.paymentMethod}</td>
                <td className="px-6 py-4">
                  <span className={`text-${t?.transactionType === "credit" ? "green" : "red"}-600 font-medium`}>
                    {t?.transactionType === "credit" ? "+" : "-"}
                    {t?.amount} BDT
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Page;
