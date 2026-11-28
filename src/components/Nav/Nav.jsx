"use client";
import React, { useState, useRef, useEffect, Suspense } from "react";
import { FaCamera, FaRegHeart, FaRegUser } from "react-icons/fa";
import { IoHomeOutline } from "react-icons/io5";
import { IoMdSearch } from "react-icons/io";
import { RiMenu2Fill, RiShoppingCartLine } from "react-icons/ri";
import Link from "next/link";
import { FiUser } from "react-icons/fi";
import { Sparkles } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { message } from "antd";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setSearchImage } from "@/redux/slice/searchImageSlice";
import ModalPage from "@/modal/Modal";
import ImageCropper from "../HomeComponent/ImageCropper";
import {
  useAutoLoginQuery,
  useFevProductQuery,
} from "@/redux/api/privateQuery";
import { changeShowCartSideBar } from "@/redux/slice/cartSideBarSlice";
import logo2 from "../../../public/banner/logo2.png";
import Image from "next/image";

const Nav = ({ isOpen, setIsOpen }) => {
  const [inputFocus, setInputFocus] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState([]);
  const searchTextRef = useRef(null);
  const parentRef = useRef(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { data } = useAutoLoginQuery();
  const cart = useAppSelector((state) => state.cart);
  const { data: fav } = useFevProductQuery();

  const clickNavItem = (name) => {
    if (name === "cart") {
      dispatch(changeShowCartSideBar(!cart?.showCartSideBar));
    }
    if (name === "home") {
      router.push("/");
    }
    if (name === "wishlist") {
      if (!data) {
        return router.push("/authentication");
      }
      router.push("/wishlist");
    }
    if (name === "profile") {
      if (!data) {
        return router.push("/authentication");
      }
      router.push("/profile");
    }
  };

  useEffect(() => {
    if (searchTextRef.current) {
      searchTextRef.current.value = searchParams.get("search") || "";
    }
  }, [searchTextRef, router.asPath]);

  const getSearchKeywords = () => {
    const key = localStorage.getItem("search-key");
    if (key) {
      setSearchKeyword(key.split(",").filter(Boolean).slice(0, 5));
    } else {
      setSearchKeyword([]);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!parentRef?.current?.contains(e.target)) {
        setInputFocus(false);
      }
    };

    window.addEventListener("click", handleClickOutside);
    return () => {
      window.removeEventListener("click", handleClickOutside);
    };
  }, []);

  const setNewSearchKey = (text) => {
    const searchKey = localStorage.getItem("search-key") || "";
    const toArray = searchKey.split(",").filter(Boolean);

    if (!toArray.includes(text)) {
      if (toArray.length >= 5) toArray.pop();
      toArray.unshift(text);
    }

    localStorage.setItem("search-key", toArray.slice(0, 5).join(","));
    getSearchKeywords();
  };

  const handleSearch = () => {
    if (searchTextRef.current?.value)
      setNewSearchKey(searchTextRef.current.value);
    searchTextRef.current.blur();
    setInputFocus(false);
    dispatch(setSearchImage(null));
    router.push(
      searchTextRef.current.value
        ? `/search?search=${searchTextRef.current.value.trim()}`
        : "/search"
    );
  };

  const clickSearchKey = (e, key) => {
    e.stopPropagation();
    searchTextRef.current.value = key;
    handleSearch();
  };

  const removeKey = (e, index) => {
    e.stopPropagation();
    const key = localStorage.getItem("search-key");
    if (!key) return;
    const toArray = key.split(",");
    toArray.splice(index, 1);
    localStorage.setItem(
      "search-key",
      toArray
        .filter((s) => s)
        .slice(0, 5)
        .join(",")
    );
    getSearchKeywords();
  };

  useEffect(() => {
    getSearchKeywords();
  }, []);

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file?.type?.includes("image")) {
      return message.error("Please select a valid image file.");
    }
    setInputFocus(false);
    searchTextRef.current.blur();
    setContent(<ImageCropper setContent={setContent} imageFile={file} />);
    e.target.value = "";
  };

  const [content, setContent] = useState(null);

  return (
    <>
      <div className="bg-cyan-700 md:px-4 px-3 py-3 md:py-4 sticky top-0 z-50">
        <div className="mx-auto flex justify-center items-center md:gap-7 gap-2">
          <Link href={"/"}>
            <Image
              src={logo2}
              alt="Brainwave Fashion Logo"
              className="w-22 md:w-30"
              priority
            />
          </Link>
          <div
            ref={parentRef}
            onClick={() => setInputFocus(true)}
            className="w-full max-w-[700px] relative"
          >
            <div className="w-full mx-auto flex justify-between items-center bg-white px-1 py-1 rounded-full gap-4">
              <label htmlFor="camera" className="cursor-pointer">
                <FaCamera className="text-xl md:text-2xl text-gray-600 ms-3" />
                <input
                  type="file"
                  name="camera"
                  id="camera"
                  accept="image/*"
                  onChange={handleImage}
                  className="hidden"
                />
              </label>
              <form
                className="flex-1/2 w-full"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearch();
                }}
              >
                <input
                  placeholder="Search by product name, keyword, or brand"
                  type="text"
                  className="outline-none w-full"
                  ref={searchTextRef}
                />
              </form>
              <button
                className="bg-cyan-700 md:w-8 md:h-8 w-7 h-7 flex justify-center items-center rounded-full hover:bg-cyan-800 transition-colors"
                onClick={handleSearch}
              >
                <IoMdSearch className="text-lg md:text-xl text-white" />
              </button>
            </div>

            {inputFocus && searchKeyword.length > 0 && (
              <div className="absolute text-xs md:text-sm top-full left-0 w-full p-2 bg-white shadow-lg rounded-lg mt-1 ">
                <p className="text-xs text-gray-400">Search Key</p>
                {searchKeyword.map((key, index) => (
                  <p
                    key={index}
                    onClick={(e) => clickSearchKey(e, key)}
                    className="flex cursor-pointer hover:bg-slate-50 justify-between items-center gap-2 p-2 border-b border-gray-100"
                  >
                    {key}
                    <span
                      className="text-gray-400 font-light"
                      onClick={(e) => removeKey(e, index)}
                    >
                      &#10006;
                    </span>
                  </p>
                ))}
              </div>
            )}
          </div>
          <div className="justify-center items-center gap-5 text-white text-2xl hidden md:flex">
            <Link
              href="/ai-saree-stylist"
              className="bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
              title="শাড়ির ছবি দিয়ে AI জুয়েলারি সাজেশন নিন"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-800" />
              AI Saree Stylist
            </Link>
            <div
              onClick={() => clickNavItem("cart")}
              className="relative cursor-pointer"
            >
              <RiShoppingCartLine />
              {Object.keys(cart?.cart).length > 0 && (
                <p className="text-sm font-medium absolute bg-red-500 min-w-5 min-h-5 flex justify-center items-center rounded-full -top-3 -right-2">
                  {Object.keys(cart?.cart).length}
                </p>
              )}
            </div>
            <div
              onClick={() => clickNavItem("wishlist")}
              className="relative cursor-pointer"
            >
              {fav?.products?.length > 0 && (
                <p className="text-sm font-medium absolute bg-red-500 min-w-5 min-h-5 flex justify-center items-center rounded-full -top-3 -right-2">
                  {fav?.products?.length}
                </p>
              )}
              <FaRegHeart />
            </div>
            <div
              onClick={() => clickNavItem("profile")}
              className="relative cursor-pointer"
            >
              <FaRegUser />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <div
        style={{ boxShadow: "1px 1px 10px 4px #BFBFBF" }}
        className="fixed bottom-0 left-0 w-full bg-cyan-700 text-white px-3 py-2 flex items-end justify-between md:hidden z-50"
      >
        <div
          onClick={() => setIsOpen(!isOpen)}
          className="flex flex-col items-center relative cursor-pointer hover:text-cyan-200 transition-colors"
        >
          <RiMenu2Fill className="text-2xl" />
          <p className="text-sm">Category</p>
        </div>
        <Link
          href={"/ai-saree-stylist"}
          className="flex flex-col items-center relative cursor-pointer text-amber-300 hover:text-amber-200 transition-colors"
        >
          <Sparkles className="text-xl" />
          <p className="text-sm">AI Stylist</p>
        </Link>
        <div
          onClick={() => clickNavItem("profile")}
          className="flex flex-col items-center relative cursor-pointer hover:text-cyan-200 transition-colors"
        >
          <FiUser className="text-2xl" />
          <p className="text-sm">Account</p>
        </div>
        <Link
          href={"/"}
          className="flex bg-white text-cyan-800 flex-col items-center cursor-pointer w-11 h-11 rounded-full justify-center hover:bg-cyan-100 transition-colors"
        >
          <IoHomeOutline className="text-3xl" />
        </Link>
        <div
          onClick={() => clickNavItem("cart")}
          className="flex flex-col items-center relative cursor-pointer hover:text-cyan-200 transition-colors"
        >
          <RiShoppingCartLine className="text-2xl" />
          <p className="text-sm">Cart</p>
          {Object.keys(cart?.cart).length > 0 && (
            <p className="text-xs font-medium absolute bg-red-500 min-w-4 min-h-4 flex justify-center items-center rounded-full -top-2 right-2">
              {Object.keys(cart?.cart).length}
            </p>
          )}
        </div>
        <div
          onClick={() => clickNavItem("wishlist")}
          className="flex flex-col items-center relative cursor-pointer hover:text-cyan-200 transition-colors"
        >
          <FaRegHeart className="text-xl" />
          <p className="text-sm">Favorite</p>
          {fav?.products?.length > 0 && (
            <p className="text-xs font-medium absolute bg-red-500 min-w-4 min-h-4 flex justify-center items-center rounded-full -top-2 right-2">
              {fav?.products?.length}
            </p>
          )}
        </div>
      </div>
      <ModalPage content={content} setContent={setContent} />
    </>
  );
};

const WrapNav = ({ isOpen, setIsOpen }) => {
  // Suspense সরানো হয়েছে, কারণ Nav পুরো client component
  return (
    <Suspense>
      <Nav isOpen={isOpen} setIsOpen={setIsOpen} />
    </Suspense>
  );
};

export default WrapNav;
