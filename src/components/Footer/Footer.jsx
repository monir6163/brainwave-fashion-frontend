"use client";
import Image from "next/image";
import img from "../../../public/ssl.webp";
import Link from "next/link";
import Logo from "../../../public/banner/logo2.png";
import { FaFacebook } from "react-icons/fa";
import { IoLogoWhatsapp } from "react-icons/io5";
import { FaInstagram, FaSquarePhoneFlip, FaTiktok } from "react-icons/fa6";
import { FaUser } from "react-icons/fa6";
import { FaMapMarkerAlt } from "react-icons/fa6";
import { IoMdMail } from "react-icons/io";

const Footer = () => {
  return (
    <div className="bg-cyan-800 p-4 md:p-8">
      <div className="mx-auto px-4 container overflow-hidden flex flex-col lg:flex-row justify-between">
        <div className="w-full md:w-1/2 ">
          <Link href="/" className="block">
            <Image src={Logo} className="w-28 mb-2 " alt="logo" />
          </Link>
          <p className="md:w-3/4 text-sm text-white">
            Brainwave Fashion Trend is one of the best Online Shopping Platform In Bangladesh
          </p>
        </div>
        <div className="w-2/3 block sm:flex text-sm mt-6 lg:mt-0">
          <ul className="text-gray-700 list-none p-0 font-thin flex flex-col text-left w-full">
            <li className="inline-block text-xl font-semibold py-2 px-3 text-white uppercase  tracking-wide">
              Pages
            </li>
            <li>
              <Link
                href="/"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                Home
              </Link>
            </li>
            <li>
              <Link
                href="/search"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                products
              </Link>
            </li>
          </ul>
          <ul className="text-gray-700 list-none p-0 font-thin flex flex-col text-left w-full">
            <li className="inline-block text-xl font-semibold py-2 px-3 text-white uppercase  tracking-wide">
              About
            </li>
            {/* <li>
              <Link
                href="/contact-us"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                Contact Us
              </Link>
            </li> */}
            <li>
              <Link
                href="/about-us"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                about us
              </Link>
            </li>
            <li>
              <Link
                href="/privacy-policy"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                Privacy Policy
              </Link>
            </li>
          </ul>
          <ul className="text-gray-700 list-none p-0 font-thin flex flex-col text-left w-full">
            {/* <li className="inline-block text-xl font-semibold py-2 px-3 text-white uppercase  tracking-wide">
              Contact
            </li>
            <li>
              <Link
                href="/"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                01616977327
              </Link>
            </li>
            <li>
              <Link
                href="/tack-order"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                Shiblusaha.mba@gmail.com
              </Link>
            </li>
            <li>
              <Link
                href="/contact-us"
                className="inline-block py-2 px-3 text-white capitalize  no-underline"
              >
                New market city complex, level 3,shop no 54, Dhaka
              </Link>
            </li> */}
            <li>
              <div className="py-2 px-3 text-white flex items-center gap-3 text-2xl">
                <a
                  href="https://www.facebook.com/share/18vWyAP7Ct/"
                  target="_blank"
                >
                  <FaFacebook className="" />
                </a>
                <a href="https://www.tiktok.com/@brainwave.fashion.trend?_t=ZS-8xm7YPY2Hab&_r=1" target="_blank">
                  <FaTiktok />
                </a>
                <a href="https://www.instagram.com/brainwavefashiontrends?igsh=MXJvY3YweXVwYzg2dg==" target="_blank">
                  <FaInstagram />
                </a>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <Image src={img} alt="ssl" className="w-full h-auto mt-5" />
      <p className="text-center text-white font-medium mt-4">
        © 2025 All rights reserved. Developed by{" "}
        <Link
          className="underline"
          href={
            "https://www.facebook.com/people/Brainwave-Digital-Solution/61558654686738/?mibextid=LQQJ4d"
          }
        >
          Brainwave Digital Solution
        </Link>
      </p>
    </div>
  );
};

export default Footer;
