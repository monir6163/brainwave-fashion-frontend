"use client";

import React, { useRef } from "react";
import Cropper from "react-cropper";
import "cropperjs/dist/cropper.css";
import { useAppDispatch } from "@/redux/hooks";
import { useRouter } from "next/navigation";
import { setSearchImage } from "@/redux/slice/searchImageSlice";

const ImageCropper = ({ imageFile, setContent }) => {
  const cropperRef = useRef(null);
  const dispatch = useAppDispatch();
  const router = useRouter();

  const handleCrop = () => {
    const cropper = cropperRef.current?.cropper;
    if (cropper) {
      const croppedCanvas = cropper.getCroppedCanvas();
      croppedCanvas.toBlob((blob) => {
        const croppedFile = new File([blob], "cropped-image.jpg", {
          type: blob.type,
        });
        dispatch(setSearchImage(croppedFile));
        const randomId = Math.random().toString(36).substring(2, 15);
        router.push(`/search?image=${randomId}`);
        setContent(null);
      }, "image/jpeg");
    }
  };

  return (
    <div className="w-full max-w-[500px] mx-auto ">
      <div className="relative w-full">
        <Cropper
          ref={cropperRef}
          src={URL.createObjectURL(imageFile)}
          className="max-w-full w-screen h-[300px] md:h-[400px]"
          initialAspectRatio={1}
          guides={false}
          background={false}
          responsive={true}
          viewMode={2}
          checkOrientation={false}
        />
      </div>
      <button
        onClick={handleCrop}
        className="mt-4 px-4 py-2 bg-cyan-700 cursor-pointer text-white rounded w-full"
      >
        Crop
      </button>
    </div>
  );
};

export default ImageCropper;
