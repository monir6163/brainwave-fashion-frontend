import { configureStore } from "@reduxjs/toolkit";
import { privateQuery } from "./api/privateQuery";
import searchImageSlice from "./slice/searchImageSlice";
import cartSlice from "./slice/cartSideBarSlice";

export const makeStore = () => {
  return configureStore({
    reducer: {
      [privateQuery.reducerPath]: privateQuery.reducer,
      searchImage: searchImageSlice,
      cart: cartSlice,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }).concat(privateQuery.middleware),
  });
};
