"use client";
import Nav from "@/components/Nav/Nav";
import SideBar from "@/components/SideBar/SideBar";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import "@ant-design/v5-patch-for-react-19";
import Footer from "@/components/Footer/Footer";
import TagManager from "react-gtm-module";
import pushToDataLayer from "@/utils/pushDatalayer";
import SpinWheelModal from "@/components/SpinWheel/SpinWheelModal";
import VoiceAssistantWidget from "@/components/VoiceAssistant/VoiceAssistantWidget";

const Layout = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  useEffect(() => {
    const timeOut = setTimeout(() => {
      TagManager.initialize({ gtmId: "GTM-5MFBP5ST" });
    }, 0);
    return () => clearTimeout(timeOut);
  }, []);

  useEffect(() => {
    const timeOut = setTimeout(() => {
      pushToDataLayer({
        event: "page_view",
        page_location: window.location.href,
        page_path: location.pathname,
        page_title: document.title,
      });
    }, 0);
    return () => clearTimeout(timeOut);
  }, [location]);

  return (
    <div>
      <Nav isOpen={isOpen} setIsOpen={setIsOpen} />
      <div className="flex">
        <SideBar isOpen={isOpen} setIsOpen={setIsOpen} />
        <div className="flex-1/2 p-2 md:p-3 overflow-hidden pb-20 md:pb-5">
          {children}
        </div>
      </div>
      <Footer />
      <SpinWheelModal />
      <VoiceAssistantWidget />
    </div>
  );
};

export default Layout;
