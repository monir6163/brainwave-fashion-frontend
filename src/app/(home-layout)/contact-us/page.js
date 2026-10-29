import React from "react";
import { FaLocationDot, FaPhoneVolume } from "react-icons/fa6";
import { IoMdMail } from "react-icons/io";

export const metadata = {
  title: "Contact Us | SHINORA MART",
  description:
    "Have questions? Feel free to reach out via email or phone. We’d love to hear from you! | SHINORA MART",
  keywords: ["contact us", "contact", "SHINORA MART"],
};

const Page = () => {
  return (
    <div className="p-3">
      <div className="mt-5 md:mt-10 mb-7 mx-auto max-w-[600px] text-center space-y-2 md:space-y-3">
        <h3 className="text-2xl font-extrabold">
          <span className="text-cyan-700">Contact</span> info
        </h3>
        <p className="md:text-xl text-gray-950">
          Have questions? Feel free to reach out via email or phone. We’d love
          to hear from you!
        </p>
      </div>
      <div
        style={{ boxShadow: "0 0 10px #9edb9e " }}
        className="grid grid-cols-1 gap-y-5  max-w-[1050px] mx-auto  border p-5 md:p-8 rounded-lg bg-white"
      >
        <div className="grid grid-cols-1 gap-5 md:gap-10">
          <div className="flex flex-col items-center text-center">
            <FaPhoneVolume className="text-2xl text-cyan-700" />
            <p className="text-lg font-medium mt-1">
              +8801616977327
            </p>
          </div>
          <div className="flex flex-col items-center text-center">
            <FaLocationDot className="text-2xl text-cyan-700" />
            <p className="text-lg font-medium mt-1">
              New market city complex,level 3,shop no 54, Dhaka
            </p>
          </div>
        </div>
        {/* <div>
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3652.377944073486!2d90.37921937601287!3d23.733898278681657!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755b8c9304f2da9%3A0x2967466c834d8152!2sNew%20Market%20City%20Complex!5e0!3m2!1sen!2sbd!4v1740135158120!5m2!1sen!2sbd"
            className="w-full h-full rounded-md"
            frameBorder="0"
            allowFullScreen
          ></iframe>
        </div> */}
      </div>
    </div>
  );
};

export default Page;
