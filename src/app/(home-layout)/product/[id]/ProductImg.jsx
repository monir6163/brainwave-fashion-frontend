/* eslint-disable react/prop-types */
import getMedia from "@/utils/getMedia";
import { Image as AntdImage, Skeleton } from "antd";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FaHeart } from "react-icons/fa6";

const ProductImg = ({
  media,
  activeIndex = 0,
  data,
  setIsFavorite,
  isFavorite,
  handleAddToWishList,
}) => {
  const [productDefaultPhoto, setProductDefaultPhoto] = useState(activeIndex || 0);
  const mainImgRef = useRef();

  const mediaKey = (media || []).map((m) => m?.name || m?._id || "").join("|");

  // ✅ media বা selected color index বদলালে মূল ছবি তাৎক্ষণিকভাবে আপডেট করা
  useEffect(() => {
    setProductDefaultPhoto(activeIndex || 0);
  }, [mediaKey, activeIndex]);

  const safeIndex =
    media?.length > 0 ? Math.min(productDefaultPhoto, media.length - 1) : 0;

  const mainPhotoSrc =
    media?.length > 0
      ? getMedia(media[safeIndex]?.name || media[0]?.name)
      : "";

  const activeImg = (i) => {
    return safeIndex === i;
  };

  return (
    <div className=" flex items-start gap-3 flex-col-reverse xl:flex-row select-none">
      <div className="xl:w-[15%] w-full grid grid-cols-5 xl:grid-cols-1 gap-3">
        {media?.map((m, i) => (
          <div
            onClick={() => setProductDefaultPhoto(i)}
            className={`relative aspect-video md:aspect-square w-full cursor-pointer rounded-md overflow-hidden ring-2 transition-all ${
              activeImg(i)
                ? "ring-cyan-700"
                : "ring-transparent hover:ring-gray-300"
            }`}
            key={m?._id || m?.name || i}
          >
            <Image
              width={500}
              height={500}
              src={getMedia(m.name)}
              className="absolute top-0 object-cover left-0 w-full h-full z-40"
              alt=""
            />
            <Skeleton.Image
              className="!w-full !h-full absolute top-0 left-0 z-20"
              active={true}
            />
          </div>
        ))}
      </div>
      <div
        ref={mainImgRef}
        className={`w-full xl:w-[85%] border border-gray-100  relative rounded-xl overflow-hidden aspect-square`}
      >
        <AntdImage
          key={mainPhotoSrc}
          width={500}
          height={500}
          preview={true}
          src={mainPhotoSrc}
          className="!w-full  left-0 top-0 absolute object-cover  !h-full z-40"
          alt=""
        />
        <FaHeart
          onClick={handleAddToWishList}
          className={`absolute top-3 cursor-pointer  right-4 z-40 text-2xl md:text-3xl ${
            isFavorite ? "text-cyan-700" : "text-white"
          }`}
        />
        <Skeleton.Image
          className="!w-full !h-full absolute top-0 left-0 z-20"
          active={true}
        />
      </div>
    </div>
  );
};

export default ProductImg;
