"use client";

import pushToDataLayer from "@/utils/pushDatalayer";
import { useEffect } from "react";

const ContactDataLayer = () => {


  useEffect(() => {
    const timeOut = setTimeout(() => {
      pushToDataLayer({
        event: "page_view",
        page_location: window.location.href,
        page_path: location.pathname,
        page_title: "Search Page",
      });
    }, 0);
    return () => clearTimeout(timeOut);
  }, []);

  return <div>
    
  </div>;
};

export default ContactDataLayer;
