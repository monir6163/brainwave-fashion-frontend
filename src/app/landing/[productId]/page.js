"use client";

import LandingOrderNow from "@/components/LandingOrderNow/LandingOrderNow";
import LandingSelectAttributeModal from "@/components/LandingSelectAttributeModal/LandingSelectAttributeModal";
import LandingTitle from "@/components/LandingTitle/LandingTitle";
import { useLandingPageDataQuery } from "@/redux/api/privateQuery";
import getMedia from "@/utils/getMedia";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useState } from "react";

const Page = () => {
  const [seeAttributeModal, setSeeAttributeModal] = useState(false);
  const params = useParams().productId;
  const { data, isLoading } = useLandingPageDataQuery(params);

  const skeletonBox = "bg-gray-200 animate-pulse rounded";

  return (
    <section className="pt-2">
      {seeAttributeModal && data && (
        <LandingSelectAttributeModal
          setSeeAttributeModal={setSeeAttributeModal}
          productDetials={data?.data?.product}
        />
      )}

      <div className="landing-container space-y-3">
        {isLoading ? (
          <div className={`${skeletonBox} h-8 w-2/3 mx-auto`} />
        ) : (
          <h1 className="text-3xl font-semibold text-[#342308] text-center">
            {data?.data?.headline}
          </h1>
        )}

        {isLoading ? (
          <div className={`${skeletonBox} h-10 w-1/2 mx-auto`} />
        ) : (
          <div className="py-3 px-14 w-fit mx-auto bg-cyan-700 rounded-lg text-white font-semibold text-xl">
            মূল্য: {data?.data?.product?.price - data?.data?.product?.discount}
            <s className="ms-2 bg-white text-cyan-700 px-3 py-1 rounded-full">
              {data?.data?.product?.price}
            </s>
          </div>
        )}

        {!isLoading && (
          <LandingOrderNow setSeeAttributeModal={setSeeAttributeModal} />
        )}
      </div>

      {isLoading ? (
        <div className={`${skeletonBox} h-8 w-2/4 mt-6 mx-auto`} />
      ) : (
        <LandingTitle title={data?.data?.product?.title} />
      )}

      <div className="p-3">
        {isLoading ? (
          <div className={`${skeletonBox} w-[500px] h-[500px] mx-auto`} />
        ) : (
          <Image
            className="mx-auto border border-cyan-700 rounded-lg"
            src={getMedia(data?.data?.img1)}
            width={500}
            height={500}
            alt="product Image"
          />
        )}
      </div>

      <div className="landing-container">
        {!isLoading && (
          <LandingOrderNow setSeeAttributeModal={setSeeAttributeModal} />
        )}
      </div>

      {isLoading ? (
        <div className={`${skeletonBox} h-8 w-2/4 mt-6 mx-auto`} />
      ) : (
        <LandingTitle title={data?.data?.title1} />
      )}

      <div className="landing-container !text-start p-5">
        {isLoading ? (
          <div className={`${skeletonBox} h-32 w-full`} />
        ) : (
          <p className="text-start md:text-xl break-words whitespace-pre-wrap">
            {data?.data?.description1}
          </p>
        )}

        {!isLoading && (
          <LandingOrderNow setSeeAttributeModal={setSeeAttributeModal} />
        )}
      </div>

      <div className="p-3 flex flex-col md:flex-row gap-3 landing-container">
        {isLoading ? (
          <div className={`${skeletonBox} w-[500px] h-[500px] mx-auto`} />
        ) : (
          <Image
            className="mx-auto border border-cyan-700 rounded-lg"
            src={getMedia(data?.data?.img2)}
            width={500}
            height={500}
            alt="product Image"
          />
        )}
      </div>

      {isLoading ? (
        <div className={`${skeletonBox} h-8 w-2/4 mt-6 mx-auto`} />
      ) : (
        <LandingTitle title={data?.data?.title2} />
      )}

      <div className="landing-container p-5">
        {isLoading ? (
          <div className={`${skeletonBox} h-32 w-full`} />
        ) : (
          <p className="text-start md:text-xl break-words whitespace-pre-wrap">
            {data?.data?.description2}
          </p>
        )}

        {!isLoading && (
          <LandingOrderNow setSeeAttributeModal={setSeeAttributeModal} />
        )}
      </div>

      <div className="p-3 landing-container">
        {isLoading ? (
          <div className={`${skeletonBox} w-[500px] h-[500px] mx-auto`} />
        ) : (
          <Image
            className="mx-auto border border-cyan-700 rounded-lg"
            src={getMedia(data?.data?.img3)}
            width={500}
            height={500}
            alt="product Image"
          />
        )}

        {!isLoading && (
          <LandingOrderNow setSeeAttributeModal={setSeeAttributeModal} />
        )}
      </div>
    </section>
  );
};

export default Page;
