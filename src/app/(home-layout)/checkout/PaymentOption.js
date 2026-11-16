"use client";

import { useState } from "react";
import img5 from "../../../../public/pay/cash-on-delivery.png";

import { message, Radio } from "antd";
import Image from "next/image";
import { useRouter } from "next/navigation";

import {
  useCreateOrderMutation,
  useMarkCheckoutConvertedMutation,
} from "@/redux/api/privateQuery";
import { useAppSelector } from "@/redux/hooks";
import {
  clearCheckoutSessionId,
  getCheckoutSessionId,
} from "@/utils/checkoutSession";
import pushToDataLayer from "@/utils/pushDatalayer";
import { getStoredUtm } from "@/utils/utm";

const PaymentOption = ({ data, deliveryCharge, discount }) => {
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const cart = useAppSelector((state) => state.cart);

  const router = useRouter();

  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const [markCheckoutConverted] = useMarkCheckoutConvertedMutation();

  /**
   * Convert cart object into array
   */
  const cartArray = Object.keys(cart?.cart || {}).map((key) => {
    return {
      key,
      ...cart?.cart[key],
    };
  });

  /**
   * Calculate subtotal
   */
  const totalPrice = cartArray.reduce((total, item) => {
    return total + Number(item?.price || 0) * Number(item?.quantity || 0);
  }, 0);

  /**
   * Calculate delivery charge
   */
  const shipping = Number(deliveryCharge || 0);

  /**
   * Calculate discount
   */
  const discountAmount = Number(discount || 0);

  /**
   * Final order value
   */
  const orderValue = totalPrice + shipping - discountAmount;

  /**
   * Place Order
   */
  const placeOrder = async () => {
    /**
     * Prepare order payload
     */
    const payload = {
      name: data?.name || "",
      phone: data?.phone || "",
      email: data?.email || "",
      address: data?.address || "",
      subDistrict: data?.upazila || "",
      district: data?.district || "",

      deliveryCharge: shipping,

      products: cart?.cart,

      paymentMethod,

      discount: discountAmount,

      utm: getStoredUtm(),
    };

    try {
      /**
       * Create order
       */
      const res = await createOrder(payload).unwrap();

      console.log("Order created:", res);

      /**
       * Mark this checkout session as converted so it drops out of the
       * admin "abandoned checkout" list. Non-fatal — never block the order.
       */
      try {
        const sessionId = getCheckoutSessionId();
        if (sessionId) {
          await markCheckoutConverted({ sessionId });
        }
        clearCheckoutSessionId();
      } catch (convertError) {
        console.error("Failed to mark checkout converted:", convertError);
      }

      /**
       * Get backend order ID
       *
       * Adjust these fields according to your API response.
       */
      const orderId =
        res?.orderId || res?.order?.orderId || res?.order?.id || res?.id || "";

      /**
       * Prepare DataLayer Items
       */
      const dataLayerItems = cartArray.map((item) => ({
        item_id: String(item?.product || item?.key || ""),
        item_name: item?.name || "",
        price: Number(item?.price || 0),
        quantity: Number(item?.quantity || 0),
      }));

      /**
       * =====================================================
       * 1. ORDER COMPLETED EVENT
       * =====================================================
       *
       * This event contains order + customer information.
       *
       * IMPORTANT:
       * Do NOT send customer.name / email / phone
       * directly to GA4.
       *
       * This can be used by your custom GTM tracking.
       */
      pushToDataLayer({
        event: "order_completed",

        order: {
          order_id: orderId,
          value: orderValue,
          currency: "BDT",

          payment_method: paymentMethod,

          shipping: shipping,

          discount: discountAmount,
        },

        customer: {
          name: data?.name || "",
          phone: data?.phone || "",
          email: data?.email || "",
          address: data?.address || "",
          upazila: data?.upazila || "",
          district: data?.district || "",
        },

        items: dataLayerItems,
      });

      /**
       * =====================================================
       * 2. GA4 PURCHASE EVENT
       * =====================================================
       *
       * Do NOT include:
       * - name
       * - phone
       * - email
       * - address
       *
       * in this GA4 event.
       */
      pushToDataLayer({
        event: "purchase",

        ecommerce: {
          transaction_id: orderId,

          affiliation: "Online Store",

          currency: "BDT",

          value: orderValue,

          shipping: shipping,

          discount: discountAmount,

          payment_type: paymentMethod,

          items: dataLayerItems,
        },
      });

      /**
       * Debug DataLayer
       */
      console.log("Purchase DataLayer pushed:", {
        event: "purchase",

        ecommerce: {
          transaction_id: orderId,
          affiliation: "Online Store",
          currency: "BDT",
          value: orderValue,
          shipping: shipping,
          discount: discountAmount,
          payment_type: paymentMethod,
          items: dataLayerItems,
        },
      });

      /**
       * Clear cart
       *
       * If your clearCart requires dispatch,
       * use your existing Redux implementation here.
       */
      // clearCart();

      /**
       * Redirect after tracking
       */
      if (res?.url) {
        window.location.href = res.url;
      } else {
        router.push("/payment-success");
      }
    } catch (error) {
      console.error("Failed to create order:", error);

      message.error("Failed to place order. Please try again.");
    }
  };

  return (
    <div className="w-full md:w-[400px] p-2 bg-white">
      <p className="font-medium text-cyan-700 md:text-base">Payment Option</p>

      <div className="space-y-3 mt-3">
        {/* 
        =====================================================
        BKASH
        =====================================================

        <div>
          <Radio
            checked={paymentMethod === "bkash"}
            onChange={(e) => setPaymentMethod(e.target.value)}
            value="bkash"
          >
            <Image
              className="w-8 md:w-14"
              src={img1}
              alt="bKash"
            />
          </Radio>
        </div>
        */}

        {/*
        =====================================================
        NAGAD
        =====================================================

        <div>
          <Radio
            checked={paymentMethod === "nagad"}
            onChange={(e) => setPaymentMethod(e.target.value)}
            value="nagad"
          >
            <Image
              className="w-8 md:w-14"
              src={img2}
              alt="Nagad"
            />
          </Radio>
        </div>
        */}

        {/*
        =====================================================
        DBBL MOBILE BANKING
        =====================================================

        <div>
          <Radio
            checked={paymentMethod === "dbblmobilebanking"}
            onChange={(e) => setPaymentMethod(e.target.value)}
            value="dbblmobilebanking"
          >
            <Image
              className="w-8 md:w-14"
              src={img3}
              alt="DBBL Mobile Banking"
            />
          </Radio>
        </div>
        */}

        {/*
        =====================================================
        CARD
        =====================================================

        <div>
          <Radio
            checked={paymentMethod === "card"}
            onChange={(e) => setPaymentMethod(e.target.value)}
            value="card"
          >
            <div className="flex items-center gap-1 text-sm font-medium text-gray-700">
              <Image
                className="w-5 md:w-8"
                src={img4}
                alt="Credit/Debit Card"
              />

              <p>Credit/Debit Card</p>
            </div>
          </Radio>
        </div>
        */}

        {/* =====================================================
            CASH ON DELIVERY
        ===================================================== */}

        <div>
          <Radio
            checked={paymentMethod === "cash"}
            onChange={(e) => setPaymentMethod(e.target.value)}
            value="cash"
          >
            <div>
              <div className="flex items-center gap-1 text-sm font-medium text-gray-700">
                <Image
                  className="w-5 md:w-8"
                  src={img5}
                  alt="Cash on Delivery"
                />

                <p>Cash on Delivery</p>
              </div>
            </div>
          </Radio>
        </div>
      </div>

      {/* =====================================================
          SUBMIT BUTTON
      ===================================================== */}

      <button
        type="button"
        onClick={placeOrder}
        disabled={isLoading}
        className="bg-cyan-700 mt-4 text-white px-6 py-2 rounded cursor-pointer hover:bg-cyan-800 transition-colors w-full text-center flex justify-center disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <svg
            className="h-5 w-5 animate-spin text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />

            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : (
          "Submit"
        )}
      </button>
    </div>
  );
};

export default PaymentOption;
