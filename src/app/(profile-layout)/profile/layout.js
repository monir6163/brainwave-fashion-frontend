"use client";
import Nav from "@/components/Nav/Nav";
import SideBar from "@/components/SideBar/SideBar";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState, Suspense } from "react";
import "@ant-design/v5-patch-for-react-19";
import ProfileSidebar from "@/components/ProfileSidebar/ProfileSidebar";
import { useAutoLoginQuery } from "@/redux/api/privateQuery";
import { RiMenu2Fill } from "react-icons/ri";

const Layout = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = usePathname();
  const { data, isLoading } = useAutoLoginQuery();
  const router = useRouter();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  useEffect(() => {
    if (!data && !isLoading) {
      router.push("/authentication");
    }
  }, [data, isLoading]);

  return (
    <div>
      <Suspense fallback={<div className="h-16 bg-gray-100 animate-pulse"></div>}>
        <Nav isOpen={isOpen} setIsOpen={setIsOpen} />
      </Suspense>
      <div className="flex">
        <ProfileSidebar isOpen={isOpen} setIsOpen={setIsOpen} />
        <div className="flex-1/2 p-2 md:p-3 overflow-hidden pb-20 md:pb-5">
          <p
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center gap-2 bg-cyan-700 justify-center py-1 text-white rounded mb-2 md:hidden"
          >
            <RiMenu2Fill />
            Menu
          </p>
          {children}
        </div>
      </div>
    </div>
  );
};

export default Layout;
