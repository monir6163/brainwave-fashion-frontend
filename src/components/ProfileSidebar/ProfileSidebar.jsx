import {
  useAutoLoginQuery,
  useGetCategoryListQuery,
} from "@/redux/api/privateQuery";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { Skeleton } from "antd";
import Image from "next/image";
import getMedia from "@/utils/getMedia";
import Link from "next/link";
import { FaCartPlus, FaHeart, FaMoneyBill, FaUser } from "react-icons/fa6";
import { BsFillCartFill } from "react-icons/bs";
import { IoLogOutSharp } from "react-icons/io5";
import { useAppDispatch } from "@/redux/hooks";
import { changeShowCartSideBar } from "@/redux/slice/cartSideBarSlice";

const ProfileSidebar = ({ isOpen, setIsOpen }) => {
  const router = useRouter();
  const { data } = useAutoLoginQuery();
  const pathName = usePathname();
  const dispatch = useAppDispatch();

  const link = [
    {
      name: "Profile",
      icon: <FaUser />,
      path: "/profile",
    },
    {
      name: "My Orders",
      icon: <BsFillCartFill />,
      path: "/profile/orders",
    },
    {
      name: "My Wishlist",
      icon: <FaHeart />,
      path: "/wishlist",
    },
    {
      name: "Transactions",
      icon: <FaMoneyBill />,
      path: "/profile/transactions",
    },
  ];

  return (
    <>
      <div
        className={`w-[250px] bg-white fixed top-0 md:top-[72px] left-0 h-full md:sticky md:min-h-[calc(100vh-72px)] z-[60] md:z-20 transition-transform duration-400 ease-in-out p-3 flex flex-col gap-3 md:gap-4 md:p-4 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {link?.map((item, index) => (
          <Link
            key={index}
            href={item.path}
            className={`flex items-center gap-3 md:text-lg  px-3 py-2 rounded-lg ${
              pathName === item.path
                ? "bg-cyan-700 text-white"
                : "text-gray-700 bg-gray-200 hover:text-gray-900"
            } `}
          >
            {item.icon}
            <span>{item.name}</span>
          </Link>
        ))}
        <div
          onClick={() => dispatch(changeShowCartSideBar(true))}
          className={`flex items-center gap-3 md:text-lg  px-3 py-2 rounded-lg text-gray-700 bg-gray-200 hover:text-gray-900 cursor-pointer `}
        >
          <FaCartPlus />
          <span>My Cart</span>
        </div>
        <div
          onClick={() => {
            localStorage.removeItem("accessToken");
            window.location.href = "/";
          }}
          className={`flex items-center gap-3 md:text-lg  px-3 py-2 rounded-lg text-gray-700 bg-gray-200 hover:text-gray-900 cursor-pointer `}
        >
          <IoLogOutSharp />
          <span>Logout</span>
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

export default ProfileSidebar;
