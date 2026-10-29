"use client";

import {
  useAutoLoginQuery,
  useUpdateProfileMutation,
} from "@/redux/api/privateQuery";
import getMedia from "@/utils/getMedia";
import { message } from "antd";
import Image from "next/image";
import { useState } from "react";
import { FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";
import { FaSquarePhoneFlip, FaUser } from "react-icons/fa6";
import { IoMdMail } from "react-icons/io";

const Page = () => {
  const { data, isLoading } = useAutoLoginQuery();
  const [isEdit, setIsEdit] = useState(false);
  const [update] = useUpdateProfileMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isEdit) return setIsEdit(true);
    try {
      await update({
        name: e.target.name.value,
        address: e.target.address.value,
      }).unwrap();
      setIsEdit(false);
      message.success("Profile updated successfully!");
    } catch (error) {
      console.log("Error updating profile:", error);
      message.error("Failed to update profile. Please try again.");
    }
  };

  return (
    <div className="p-5 bg-white md:p-10 border w-full overflow-hidden rounded-sm  border-gray-200 flex md:justify-center">
      {data && (
        <div>
          <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6 md:p-10 md:bg-gray-100 rounded-lg">
            <Image
              src={getMedia(data?.avatar)}
              alt="Profile Picture"
              width={500}
              height={500}
              className=" max-w-[70px] md:max-w-[200px] rounded-full w-full border border-gray-300"
            />
            <div>
              <form
                onSubmit={handleSubmit}
                action=""
                className={`${
                  isEdit ? "flex flex-col gap-4" : "flex flex-col gap-0"
                }`}
              >
                <h1 className="md:text-lg flex items-center ">
                  <FaUser className="text-cyan-700" />
                  <input
                    defaultValue={data?.name || "Not Available"}
                    type="text"
                    name="name"
                    required
                    disabled={!isEdit}
                    className={`outline-none p-2 w-full ${
                      isEdit
                        ? "border border-gray-300 ms-2 rounded-md"
                        : "bg-transparent"
                    }`}
                  />
                </h1>
                <h1 className="md:text-lg flex items-center ">
                  <FaPhoneAlt className="text-cyan-700" />
                  <input
                    defaultValue={data?.email || "Not Available"}
                    type="text"
                    name="email"
                    required
                    disabled
                    className={`outline-none p-2 w-full ${
                      isEdit
                        ? "border border-gray-300 ms-2 rounded-md"
                        : "bg-transparent"
                    }`}
                  />
                </h1>
                {/* <h1 className="md:text-lg flex items-center ">
                  <FaPhoneAlt className="text-cyan-700" />
                  <input
                    defaultValue={data?.phone || "Not Available"}
                    type="text"
                    name="phone"
                    required
                    disabled={!isEdit}
                    className={`outline-none p-2 w-full ${
                      isEdit
                        ? "border border-gray-300 ms-2 rounded-md"
                        : "bg-transparent"
                    }`}
                  />
                </h1> */}
                <h1 className="md:text-lg flex items-center ">
                  <FaMapMarkerAlt className="text-cyan-700" />
                  <input
                    defaultValue={data?.address || "Not Available"}
                    type="text"
                    name="address"
                    required
                    disabled={!isEdit}
                    className={`outline-none p-2 w-full ${
                      isEdit
                        ? "border border-gray-300 ms-2 rounded-md"
                        : "bg-transparent"
                    }`}
                  />
                </h1>
                <button className="bg-cyan-700 text-white px-6 py-2 rounded flex items-center gap-2 cursor-pointer hover:bg-cyan-800 transition-colors mt-4 w-fit">
                  {isEdit ? "Save Changes" : "Edit Profile"}
                </button>
              </form>
            </div>
          </div>
          {data?.accountManager && (
            <div className="bg-orange-100 w-full p-3 mt-5 rounded flex items-center justify-between">
              <div>
                <h1 className="text-gray-500">Account Manager</h1>
                <h1 className="font-semibold uppercase mt-2">
                  {data?.accountManager?.name || "Not Available"}
                </h1>
                <h1 className="font-medium uppercase">
                  {data?.accountManager?.phone || "Not Available"}
                </h1>
              </div>
              <div
                onClick={() => {
                  window.open(
                    `tel:${data?.accountManager?.phone || ""}`,
                    "_blank"
                  );
                }}
              >
                <FaSquarePhoneFlip className="text-2xl md:text-4xl text-orange-500 cursor-pointer" />
              </div>{" "}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Page;
