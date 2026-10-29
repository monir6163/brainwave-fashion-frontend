import { useGetCategoryListQuery } from "@/redux/api/privateQuery";
import { useRouter } from "next/navigation";
import React from "react";
import Categories from "./Categories/Categories";
import { Skeleton } from "antd";

const SideBar = ({ isOpen, setIsOpen }) => {
  const router = useRouter();
  const { data, isLoading } = useGetCategoryListQuery();
  return (
    <>
      <div
        className={`w-[250px] bg-white fixed top-0 md:top-[72px] left-0 h-full md:sticky md:min-h-[calc(100vh-72px)] z-[60] md:z-20 transition-transform duration-400 ease-in-out py-2 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {isLoading && (
          <div className="p-3 grid gap-2">
            {new Array(10).fill(0).map((_, i) => (
              <Skeleton key={i} active />
            ))}
          </div>
        )}
        <div>
          <div className="grid gap-4 uppercase">
            {data?.category?.map((item, i) => (
              <Categories item={item} key={i} />
            ))}
          </div>
        </div>
      </div>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black md:hidden opacity-50 z-50"
          onClick={() => setIsOpen(false)}
        ></div>
      )}
    </>
  );
};

export default SideBar;
