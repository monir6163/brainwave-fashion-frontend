"use client";
import { setCart } from "@/redux/slice/cartSideBarSlice";
import { makeStore } from "@/redux/store";
import { useEffect, useRef } from "react";
import { Provider } from "react-redux";

export default function StoreProvider({ children }) {
  const storeRef = useRef(undefined);

  useEffect(() => {
    if (storeRef.current) {
      const cart = localStorage.getItem("cart-item");
      storeRef.current.dispatch(setCart(JSON.parse(cart) || {}));
    }
  }, [storeRef.current]);

  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  return <Provider store={storeRef.current}>{children}</Provider>;
}
