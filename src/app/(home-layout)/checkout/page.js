"use client";
import ModalPage from "@/modal/Modal";
import {
  useAutoLoginQuery,
  useGetCouponByCodeMutation,
  useSaveAbandonedCheckoutMutation,
} from "@/redux/api/privateQuery";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { getAttribute } from "@/utils/cart";
import { getCheckoutSessionId } from "@/utils/checkoutSession";
import getMedia from "@/utils/getMedia";
import pushToDataLayer from "@/utils/pushDatalayer";
import { getStoredUtm } from "@/utils/utm";
import { message, Radio } from "antd";
import dayjs from "dayjs";
import {
  Building2,
  LocateFixed,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { IoCartOutline, IoTrashOutline } from "react-icons/io5";
import PaymentOption from "./PaymentOption";

const Page = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    getValues,
  } = useForm();

  const [content, setContent] = useState(null);
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart);
  const [deliveryCharge, setDeliveryCharge] = useState(70);
  const { data: userInfo } = useAutoLoginQuery();
  const cartArray = Object.keys(cart?.cart).map((key) => {
    return {
      key: key,
      ...cart?.cart[key],
    };
  });
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [findCoupon] = useGetCouponByCodeMutation();
  const [saveAbandonedCheckout] = useSaveAbandonedCheckoutMutation();

  // Persist a partially-filled checkout so it shows up in the admin panel if
  // the customer leaves without ordering. Fires on every field blur (see the
  // onBlur passed to register below). Wrapped so it can never break checkout.
  const captureAbandonedCheckout = () => {
    try {
      const values = getValues();
      const hasAny = ["name", "phone", "address", "upazila", "district"].some(
        (key) => values?.[key] && String(values[key]).trim() !== "",
      );
      if (!hasAny) return;

      saveAbandonedCheckout({
        sessionId: getCheckoutSessionId(),
        name: values.name || "",
        phone: values.phone || "",
        email: values.email || "",
        address: values.address || "",
        subDistrict: values.upazila || "",
        district: values.district || "",
        products: cart?.cart || {},
        deliveryCharge,
        discount: appliedCoupon?.discountValue || 0,
        couponCode: appliedCoupon?.code || couponCode || "",
        utm: getStoredUtm(),
      });
    } catch (error) {
      console.error("Abandoned checkout capture failed:", error);
    }
  };

  useEffect(() => {
    setAppliedCoupon(null);
    setCouponCode("");
  }, [cart?.cart]);

  const totalPrice = cartArray.reduce((total, item) => {
    return total + item?.price * item.quantity;
  }, 0);

  useEffect(() => {
    if (typeof window === "undefined" || totalPrice <= 0 || appliedCoupon) return;
    const pendingCode = localStorage.getItem("bw_pending_spin_coupon");
    if (!pendingCode) return;

    setCouponCode(pendingCode);
    findCoupon(pendingCode)
      .unwrap()
      .then((res) => {
        if (res?.data && res.data.discountValue <= totalPrice) {
          setAppliedCoupon(res.data);
          message.success(`Spin Coupon applied: ${res.data.code} (-৳${res.data.discountValue})`);
        }
      })
      .catch(() => {});
  }, [totalPrice, appliedCoupon, findCoupon]);

  const getInTotalPrice = () => {
    if (appliedCoupon) {
      return totalPrice + deliveryCharge - appliedCoupon?.discountValue;
    }
    return totalPrice + deliveryCharge;
  };

  useEffect(() => {
    const timeOut = setTimeout(() => {
      if (cartArray?.length > 0 && totalPrice > 0) {
        pushToDataLayer({
          event: "begin_checkout",
          ecommerce: {
            currency: "BDT",
            value: getInTotalPrice(),
            items: [
              ...cartArray?.map((item) => ({
                item_name: item?.name,
                item_id: item?.product,
                price: item?.price,
                quantity: item?.quantity,
              })),
            ],
          },
        });
      }
    }, 0);
    return () => clearTimeout(timeOut);
  }, [cartArray, totalPrice, getInTotalPrice]);

  const onSubmit = (data) => {
    setContent(
      React.cloneElement(
        <PaymentOption
          discount={appliedCoupon?.discountValue || 0}
          deliveryCharge={deliveryCharge}
          data={data}
        />,
        {
          key: Date.now(),
        },
      ),
    );
  };

  const applyCoupon = async () => {
    try {
      if (!couponCode) {
        message.error("Please enter a coupon code.");
        return;
      }
      const res = await findCoupon(couponCode).unwrap();
      if (res?.data?.discountValue > totalPrice) {
        message.error("Coupon discount cannot be greater than total price.");
        return;
      } else {
        setAppliedCoupon(res?.data);
        message.success(`Coupon applied: ${res?.data?.code}`);
      }
    } catch (error) {
      console.error("Error applying coupon:", error);
      message.error(
        error?.data?.message || "Failed to apply coupon. Please try again.",
      );
    }
  };

  return (
    <>
      <div className="p-2 bg-white md:p-3 border w-full overflow-hidden rounded-sm  border-gray-200 flex items-center justify-between flex-wrap gap-3">
        <div className="text-lg md:text-xl font-medium flex items-center gap-2">
          <IoCartOutline className="text-xl md:text-2xl" />
          <p>Checkout</p>
        </div>
        <p>{dayjs().format("MMMM D, YYYY")}</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col lg:flex-row gap-2 mt-2"
      >
        <div className="p-2 bg-white md:p-3 border overflow-hidden rounded-sm  border-gray-200 flex-1/2">
          <div className="space-y-3">
            {/* Name */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Full Name
              </label>
              <div className="relative">
                <User
                  className="absolute left-3 top-2.5 text-gray-400"
                  size={18}
                />
                <input
                  type="text"
                  {...register("name", {
                    required: "Name is required",
                    onBlur: captureAbandonedCheckout,
                  })}
                  className="w-full pl-10 rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="John Doe"
                  autoComplete="off"
                />
              </div>
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Phone
              </label>
              <div className="relative">
                <Phone
                  className="absolute left-3 top-2.5 text-gray-400"
                  size={18}
                />
                <input
                  type="tel"
                  {...register("phone", {
                    required: "Phone number is required",
                    pattern: {
                      value: /^[0-9]{10,14}$/,
                      message: "Enter a valid phone number",
                    },
                    onBlur: captureAbandonedCheckout,
                  })}
                  className="w-full pl-10 rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  autoComplete="off"
                  placeholder="01XXXXXXXXX"
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.phone.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Email <span className="text-gray-400">(Optional)</span>
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-3 top-2.5 text-gray-400"
                  size={18}
                />
                <input
                  type="email"
                  {...register("email", {
                    pattern: {
                      value: /^\S+@\S+$/i,
                      message: "Invalid email address",
                    },
                  })}
                  disabled={userInfo?.email ? true : false}
                  defaultValue={userInfo?.email || ""}
                  className="w-full pl-10 rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Address */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Delivery Address
              </label>
              <div className="relative">
                <MapPin
                  className="absolute left-3 top-2.5 text-gray-400"
                  size={18}
                />
                <input
                  type="text"
                  {...register("address", {
                    required: "Address is required",
                    onBlur: captureAbandonedCheckout,
                  })}
                  className="w-full pl-10 rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="Your address"
                  autoComplete="off"
                />
              </div>
              {errors.address && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.address.message}
                </p>
              )}
            </div>

            {/* Upazila */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Upazila
              </label>
              <div className="relative">
                <LocateFixed
                  className="absolute left-3 top-2.5 text-gray-400"
                  size={18}
                />
                <input
                  type="text"
                  {...register("upazila", {
                    required: "Upazila is required",
                    onBlur: captureAbandonedCheckout,
                  })}
                  className="w-full pl-10 rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="Your Upazila"
                  autoComplete="off"
                />
              </div>
              {errors.upazila && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.upazila.message}
                </p>
              )}
            </div>

            {/* District */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                District
              </label>
              <div className="relative">
                <Building2
                  className="absolute left-3 top-2.5 text-gray-400"
                  size={18}
                />
                <input
                  type="text"
                  {...register("district", {
                    required: "District is required",
                    onBlur: captureAbandonedCheckout,
                  })}
                  className="w-full pl-10 rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="Your District"
                  autoComplete="off"
                />
              </div>
              {errors.district && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.district.message}
                </p>
              )}
            </div>
          </div>
          <div className="mt-5 space-y-5">
            {cartArray?.map((cartItem, i) => (
              <div key={i} className="flex items-center gap-3 justify-between">
                <div className="flex items-center gap-3">
                  <Image
                    className="border border-main rounded-lg w-10 h-10 lg:w-[50px] lg:h-[50px]"
                    src={getMedia(cartItem?.image)}
                    height={100}
                    width={100}
                    alt="cart item"
                  />
                  <div className="overflow-hidden">
                    <h5 className="font-semibold text-xs md:text-sm truncate">
                      {cartItem?.name}
                    </h5>
                    <h6 className="text-gray-600">
                      Tk. {cartItem?.price * cartItem?.quantity}.00
                    </h6>
                    <div className="text-gray-500 text-sm mb-[4px] flex flex-wrap gap-1px">
                      {getAttribute(cartItem)}
                    </div>
                  </div>
                </div>
                <p>{cartItem?.quantity}x</p>
              </div>
            ))}
          </div>
        </div>
        <div className="p-2 bg-white md:p-3 border overflow-hidden rounded-sm  border-gray-200 w-full lg:w-[40%] h-fit">
          <div className="mt-5">
            <p className="font-medium text-cyan-700">Delivery Charge</p>
            <div className="mt-2 space-y-2">
              <div>
                <Radio
                  checked={deliveryCharge === 70}
                  onChange={(e) => setDeliveryCharge(+e.target.value)}
                  value={70}
                >
                  <p className="text-sm font-medium text-gray-700">
                    Inside Dhaka City: Tk. 70.00
                  </p>
                </Radio>
              </div>
              <div>
                <Radio
                  checked={deliveryCharge === 130}
                  onChange={(e) => setDeliveryCharge(+e.target.value)}
                  value={130}
                >
                  <p className="text-sm font-medium text-gray-700">
                    Outside Dhaka City: Tk. 130.00
                  </p>
                </Radio>
              </div>
            </div>
          </div>

          {!appliedCoupon ? (
            <div className="bg-[#f3f8f9] p-4 rounded-md  mx-auto mt-5">
              <div className=" flex">
                <input
                  type="text"
                  placeholder="Coupon Code"
                  className="flex-1 px-3 py-2 rounded-l-md border bg-white border-gray-300 outline-none"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />
                <button
                  onClick={applyCoupon}
                  type="button"
                  className="bg-cyan-700 hover:bg-[#006776] cursor-pointer text-white px-4 py-2 rounded-r-md"
                >
                  Apply
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between l bg-white py-2 px-2 rounded-full mt-5">
              <span className="text-[14px] text-cyan-700 font-medium">
                Discount ({appliedCoupon?.code})
              </span>
              <span className="text-[14px] text-cyan-700 font-semibold">
                -Tk. {appliedCoupon?.discountValue || 0}.00
              </span>
              <button
                onClick={() => setAppliedCoupon(null)}
                className="rounded-full bg-cytext-cyan-700 p-1"
              >
                <IoTrashOutline className="text-red-600 md:text-lg cursor-pointer" />
              </button>
            </div>
          )}

          <div className="bg-gray-100 p-3 text-gray-700 rounded-lg my-5 space-y-1">
            <div className="flex justify-between  text-sm md:text-base">
              <p>Sub Total</p>
              <p className="font-medium">Tk. {totalPrice}.00</p>
            </div>
            <div className="flex justify-between  text-sm md:text-base">
              <p>Delivery Charge</p>
              <p className="font-medium">Tk. {deliveryCharge}.00</p>
            </div>
            <div className="flex justify-between  text-sm md:text-base">
              <p>Discount</p>
              <p className="font-medium">
                Tk. {appliedCoupon?.discountValue || 0}.00
              </p>
            </div>
            <div className="flex justify-between border-t pt-1 mt-2 border-gray-300 text-sm md:text-base">
              <p>Total</p>
              <p className="font-medium">Tk. {getInTotalPrice()}.00</p>
            </div>
          </div>

          <button
            disabled={!cartArray?.length}
            className="bg-cyan-700 disabled:bg-gray-400 text-white px-6 py-2 rounded  cursor-pointer hover:bg-cyan-800 transition-colors w-full text-center "
          >
            Place Order
          </button>
        </div>
      </form>
      <ModalPage content={content} setContent={setContent} />
    </>
  );
};

export default Page;
