import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const baseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:5221/api/v1",
  credentials: "include",

  prepareHeaders: (headers) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

let retryRefresh = false;

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401 && !retryRefresh) {
    localStorage.removeItem("accessToken");
  }

  return result;
};

export const privateQuery = createApi({
  reducerPath: "privateQuery",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Order", "User", "Transaction", "Wishlist"],
  endpoints: (builder) => ({
    getCategoryList: builder.query({
      query: () => {
        return {
          url: "/api/v1/category/get-category-list",
        };
      },
    }),
    searchProduct: builder.query({
      query: (data) => {
        return {
          url: `/api/v1/product/search?${data?.params}`,
        };
      },
    }),
    searchProductCustom: builder.mutation({
      query: (data) => {
        return {
          url: `/api/v1/product/search?${data?.params}`,
          method: data?.method || "GET",
          body: data?.body || null,
        };
      },
    }),
    trendingProduct: builder.query({
      query: (params) => {
        return {
          url: `/api/v1/product/trending?${params}`,
        };
      },
    }),
    productDetails: builder.query({
      query: (id) => {
        return {
          url: `/api/v1/product/detail/${id}`,
        };
      },
    }),
    relatedProduct: builder.query({
      query: (id) => {
        return {
          url: `/api/v1/product/related?product=${id}`,
        };
      },
    }),
    addToWishLIst: builder.mutation({
      query: (id) => {
        return {
          url: `/api/v1/product/wishlist/${id}`,
          method: "POST",
        };
      },
      invalidatesTags: (result, error, id) => [{ type: "Wishlist" }],
    }),
    createOrder: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/order/multi`,
          method: "POST",
          body: body,
        };
      },
      invalidatesTags: (result, error) => [
        { type: "Order" },
        { type: "Transaction" },
      ],
    }),
    landingPageData: builder.query({
      query: (id) => {
        return {
          url: `/api/v1/landing-page/${id}`,
        };
      },
    }),
    getOrderByPhone: builder.query({
      query: (email) => {
        return {
          url: `/api/v1/order/my-order?phone=${email}`,
        };
      },
      providesTags: (result, error, email) => [{ type: "Order" }],
    }),
    signUp: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/auth/signup`,
          method: "POST",
          body: body,
        };
      },
    }),
    login: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/auth/login`,
          method: "POST",
          body: body,
        };
      },
    }),
    sendOtp: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/auth/signup-otp`,
          method: "POST",
          body: body,
        };
      },
    }),
    forgotPassword: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/auth/forgot-pass`,
          method: "POST",
          body: body,
        };
      },
    }),
    updateProfile: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/auth/update-profile`,
          method: "PUT",
          body: body,
        };
      },
      invalidatesTags: (result, error) => [{ type: "User" }],
    }),
    resetPassword: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/auth/reset-pass`,
          method: "POST",
          body: body,
        };
      },
    }),
    autoLogin: builder.query({
      query: (body) => {
        return {
          url: `/api/v1/auth/auto-login`,
        };
      },
      providesTags: (result, error) => [{ type: "User" }],
    }),
    fevProduct: builder.query({
      query: () => {
        return {
          url: `/api/v1/product/fav`,
        };
      },
      providesTags: (result, error) => [{ type: "Wishlist" }],
    }),
    getTransaction: builder.query({
      query: (email) => {
        return {
          url: `/api/v1/order/transaction?phone=${email}`,
        };
      },
      providesTags: (result, error, email) => [{ type: "Transaction" }],
    }),
    getCouponByCode: builder.mutation({
      query: (code) => {
        return {
          url: `/api/v1/coupon/${code}`,
        };
      },
    }),
    // Capture partially-filled checkout forms (abandoned checkouts). Fired on
    // field blur; the backend upserts one row per sessionId.
    saveAbandonedCheckout: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/abandoned-checkout`,
          method: "POST",
          body: body,
        };
      },
    }),
    // Mark the captured checkout as converted once the order is placed.
    markCheckoutConverted: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/abandoned-checkout/convert`,
          method: "POST",
          body: body,
        };
      },
    }),
    // Self-hosted AI Saree-to-Jewelry Matcher
    matchSareeJewelry: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/ai/saree-match`,
          method: "POST",
          body: body,
        };
      },
    }),
    // Generative AI Virtual Jewelry Try-On
    generateAiTryOn: builder.mutation({
      query: (body) => {
        return {
          url: `/api/v1/ai/try-on`,
          method: "POST",
          body: body,
        };
      },
    }),
    // Neural background-removed & CORS-safe base64 jewelry cutout
    getJewelryCutout: builder.query({
      query: (arg) => {
        const name = typeof arg === "object" ? arg?.name : arg;
        const mode = typeof arg === "object" ? arg?.mode || "earrings" : "earrings";
        return {
          url: `/api/v1/ai/jewelry-cutout?name=${encodeURIComponent(name)}&mode=${encodeURIComponent(mode)}`,
        };
      },
    }),
    getSpinStatus: builder.query({
      query: ({ visitorId = "", userEmail = "" } = {}) => ({
        url: `/api/v1/spin/status?visitorId=${encodeURIComponent(visitorId)}&userEmail=${encodeURIComponent(userEmail)}`,
      }),
    }),
    playSpinWheel: builder.mutation({
      query: (body) => ({
        url: `/api/v1/spin/play`,
        method: "POST",
        body,
      }),
    }),
    askVoiceRagAssistant: builder.mutation({
      query: (body) => ({
        url: `/api/v1/ai/voice-rag`,
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useGetCategoryListQuery,
  useSearchProductQuery,
  useProductDetailsQuery,
  useRelatedProductQuery,
  useCreateOrderMutation,
  useLandingPageDataQuery,
  useGetOrderByPhoneQuery,
  useTrendingProductQuery,
  useSearchProductCustomMutation,
  useAddToWishLIstMutation,
  useSignUpMutation,
  useLoginMutation,
  useSendOtpMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useAutoLoginQuery,
  useFevProductQuery,
  useUpdateProfileMutation,
  useGetTransactionQuery,
  useGetCouponByCodeMutation,
  useSaveAbandonedCheckoutMutation,
  useMarkCheckoutConvertedMutation,
  useMatchSareeJewelryMutation,
  useGenerateAiTryOnMutation,
  useGetJewelryCutoutQuery,
  useGetSpinStatusQuery,
  usePlaySpinWheelMutation,
  useAskVoiceRagAssistantMutation,
} = privateQuery;
