/* eslint-disable react/prop-types */

import { useAppDispatch } from "@/redux/hooks";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FaChevronRight } from "react-icons/fa";
import SubCategories from "../SubCategories/SubCategories";
import getMedia from "@/utils/getMedia";
import { setSearchImage } from "@/redux/slice/searchImageSlice";
// import SubCategories from "../SubCategories/SubCategories";

// eslint-disable-next-line react/prop-types
const Categories = ({ item }) => {
  const [showSubCategories, setShowSubCategories] = useState(false);
  const navigate = useRouter();
  const dispatch = useAppDispatch();

  const showSubCategory = () => {
    dispatch(setSearchImage(null));
    navigate.push(`/search?category=${item?._id}&categoryName=${item?.name}`);
    if (item?.subCategory?.length > 0) {
      setShowSubCategories(!showSubCategories);
    }
  };

  return (
    <div className="  px-5 py-2 ">
      <div
        onClick={showSubCategory}
        className="flex items-center justify-between gap-2  duration-300 relative cursor-pointer"
      >
        <div className="flex cursor-pointer items-center gap-3  duration-300">
          <Image
            width={24}
            height={24}
            className="w-6 h-6"
            src={getMedia(item?.avatar)}
            alt=""
          />
          <p className={`text-xs md:text-sm`}>{item.name}</p>
        </div>
        {item?.subCategory?.length > 0 && (
          <FaChevronRight
            className={`text-xs opacity-40 cursor-pointer duration-300 ${
              showSubCategories ? "rotate-90" : "rotate-0"
            }`}
          />
        )}
      </div>

      <div
        className={` transition-all sub-categories  overflow-hidden ease-in h-full ml-8 mt-1 max-h-0 border-s border-gray-300 px-2 ${
          showSubCategories
            ? "ease-in duration-700 max-h-[900px]"
            : "max-h-0 ease-out duration-500"
        }`}
      >
        {item.subCategory.map((sub, i) => (
          <SubCategories key={i} sub={sub} />
        ))}
      </div>
    </div>
  );
};

export default Categories;
