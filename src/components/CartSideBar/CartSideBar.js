"use client";

import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { changeShowCartSideBar } from "@/redux/slice/cartSideBarSlice";
import {
  addToCart,
  getAttribute,
  increaseQuantity,
  reduceQuantity,
  removeFromCart,
} from "@/utils/cart";
import getMedia from "@/utils/getMedia";
import { message } from "antd";
import Image from "next/image";
import Link from "next/link";

import { FaMinus, FaPlus } from "react-icons/fa6";
import { GoInbox } from "react-icons/go";
import { RxCross2 } from "react-icons/rx";

import { Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { useRelatedProductQuery } from "@/redux/api/privateQuery";
import pushToDataLayer from "@/utils/pushDatalayer";
import { isProductOutOfStock } from "@/utils/stock";
import "swiper/css";
import "swiper/css/navigation";

const CartSideBar = () => {
  const dispatch = useAppDispatch();
  const cart = useAppSelector((state) => state.cart);
  const pId =
    cart.cart.length > 0
      ? Object.values(cart?.cart)[0]?.product
      : "6a7eec2b5cdcba6ca9c906b8";
  const { data: relatedProducts, isLoading } = useRelatedProductQuery(pId);

  /**
   * Close cart sidebar
   */
  const closeCartSideBar = () => {
    dispatch(changeShowCartSideBar(false));
  };

  /**
   * Convert cart object into array
   */
  const cartArray = Object.keys(cart?.cart || {}).map((key) => {
    return {
      key,
      ...cart.cart[key],
    };
  });

  /**
   * Calculate total price
   */
  const totalPrice = cartArray.reduce((total, item) => {
    return total + item.price * item.quantity;
  }, 0);

  /**
   * Remove item
   */
  const handleRemoveFromCart = (id) => {
    removeFromCart(dispatch, id);
  };

  /**
   * Increase quantity
   */
  const handleAddQuantity = (id) => {
    increaseQuantity(dispatch, id);
  };

  /**
   * Reduce quantity
   */
  const handleReduceQuantity = (id) => {
    reduceQuantity(dispatch, id);
  };

  const handleBuyOrCart = (action, data) => {
    console.log("data", data);
    try {
      if (isProductOutOfStock(data)) {
        throw new Error("This product is out of stock");
      }
      addToCart(dispatch, {
        product: data?._id,
        name: data?.title,
        price: data?.price - data?.discount,
        image: data?.media?.name,
        quantity: 1,
        color: "",
        material: "",
        height: "",
        size: "",
        variant: "",
        width: "",
      });

      pushToDataLayer({
        event: "add_to_cart",
        ecommerce: {
          currency: "BDT",
          value: (data?.price - data?.discount) * 1,
          items: [
            {
              item_name: data?.title,
              item_id: data?._id,
              price: data?.price - data?.discount,
              currency: "BDT",
              quantity: 1,
            },
          ],
        },
      });

      if (action === "buy") {
        router.push("/checkout");
      } else {
        dispatch(changeShowCartSideBar(true));

        message.success("Product added to cart successfully!");
      }
    } catch (error) {
      message.error(error?.message || "Something went wrong");
    }
  };

  return (
    <div>
      {/* =========================================
          BACKDROP
      ========================================= */}
      <div
        onClick={closeCartSideBar}
        className={`fixed top-0 left-0 w-full h-full bg-black/25 backdrop-blur-sm duration-300 z-[1000] ${
          cart?.showCartSideBar ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      {/* =========================================
          CART SIDEBAR
      ========================================= */}
      <div
        className={`p-3 h-full w-full sm:w-[400px] fixed z-[2000] top-0 duration-500 ease-in-out ${
          cart?.showCartSideBar ? "right-0" : "-right-[100%]"
        }`}
      >
        <div className="bg-white h-full w-full rounded-lg relative overflow-hidden">
          {/* =========================================
              HEADER
          ========================================= */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h4 className="text-xl font-semibold">Shopping Cart</h4>

            <button
              type="button"
              onClick={closeCartSideBar}
              aria-label="Close cart"
              className="cursor-pointer"
            >
              <RxCross2 className="text-xl hover:text-cyan-700 duration-300" />
            </button>
          </div>

          {/* =========================================
              SCROLLABLE CONTENT
          ========================================= */}
          <div className="h-full overflow-y-auto px-5 pt-2 pb-[150px]">
            {cartArray.length > 0 ? (
              <>
                {/* =========================================
                    CART ITEMS
                ========================================= */}
                <div className="space-y-4">
                  {cartArray.map((cartItem, index) => (
                    <div
                      key={`${cartItem.key}-${index}`}
                      className="flex items-center gap-3"
                    >
                      {/* Product Image */}
                      <Image
                        className="border border-gray-200 rounded-lg w-[65px] h-[65px] lg:w-[75px] lg:h-[75px] object-cover flex-shrink-0"
                        src={getMedia(cartItem?.image)}
                        height={100}
                        width={100}
                        alt={cartItem?.name || "Cart item"}
                      />

                      {/* Product Information */}
                      <div className="overflow-hidden flex-1">
                        {/* Product Name */}
                        <h5 className="font-semibold text-xs md:text-sm truncate">
                          {cartItem?.name}
                        </h5>

                        {/* Product Price */}
                        <h6 className="text-gray-600 text-sm mt-0.5">
                          Tk. {cartItem?.price * cartItem?.quantity}
                          .00
                        </h6>

                        {/* Attributes */}
                        <div className="text-gray-500 text-xs mb-1 flex flex-wrap">
                          {getAttribute(cartItem)}
                        </div>

                        {/* Quantity + Remove */}
                        <div className="flex items-center gap-3">
                          {/* Quantity */}
                          <div className="flex items-center border border-cyan-700 w-fit rounded-[5px] overflow-hidden">
                            {/* Minus */}
                            <button
                              type="button"
                              disabled={cartItem?.quantity <= 1}
                              onClick={() =>
                                handleReduceQuantity(cartItem?.key)
                              }
                              className={`${
                                cartItem?.quantity <= 1
                                  ? "bg-cyan-700/50 cursor-not-allowed"
                                  : "bg-cyan-700 hover:bg-cyan-800"
                              } text-white p-[4px] md:p-[5px] transition`}
                            >
                              <FaMinus className="text-[10px]" />
                            </button>

                            {/* Quantity Number */}
                            <div className="px-3 text-sm min-w-[35px] text-center">
                              {cartItem?.quantity}
                            </div>

                            {/* Plus */}
                            <button
                              type="button"
                              onClick={() => handleAddQuantity(cartItem?.key)}
                              className="bg-cyan-700 hover:bg-cyan-800 text-white p-[4px] md:p-[5px] transition"
                            >
                              <FaPlus className="text-[10px]" />
                            </button>
                          </div>

                          {/* Remove */}
                          <button
                            type="button"
                            onClick={() => handleRemoveFromCart(cartItem?.key)}
                            className="text-cyan-700 hover:text-red-500 text-sm underline cursor-pointer transition"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* =========================================
                    YOU MAY ALSO LIKE
                ========================================= */}
                {relatedProducts?.products?.length > 0 && (
                  <div className="mt-7 mb-7">
                    {/* Section Title */}
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="text-base font-semibold">
                        You May Also Like
                      </h5>
                    </div>

                    {/* Product Slider */}
                    <Swiper
                      modules={[Navigation]}
                      navigation
                      spaceBetween={10}
                      slidesPerView={2}
                      className="recommended-products-slider"
                    >
                      {relatedProducts?.products?.map((product) => (
                        <SwiperSlide key={product._id}>
                          <Link
                            href={`/product/${product._id}`}
                            onClick={closeCartSideBar}
                            className="flex flex-col gap-2"
                          >
                            <div className="border border-gray-200 rounded-lg overflow-hidden bg-white h-full">
                              {/* Product Image */}
                              <div className="relative w-full aspect-square bg-gray-100">
                                <Image
                                  src={getMedia(product?.media?.name)}
                                  alt={product.title}
                                  fill
                                  sizes="180px"
                                  className="object-cover"
                                />
                              </div>

                              {/* Product Details */}
                              <div className="p-2">
                                {/* Name */}
                                <h6 className="text-xs font-medium truncate">
                                  {product.title}
                                </h6>

                                {/* Price */}
                                <p className="text-sm font-semibold text-cyan-700 mt-1">
                                  Tk. {product.price}.00
                                </p>

                                {/* jodi kono products attribute tahke tahole add to cart hide hobe */}

                                {/* Add To Cart */}
                                {isProductOutOfStock(product) ||
                                (product?.status &&
                                  product?.status !== "active") ? (
                                  <button
                                    type="button"
                                    disabled
                                    aria-disabled="true"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                    className="bg-gray-300 text-gray-500 w-full p-1.5 text-sm font-semibold rounded-lg cursor-not-allowed mt-2"
                                  >
                                    Stock Out
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleBuyOrCart("cart", product);
                                    }}
                                    className={`${
                                      product?.attributes?.length > 0
                                        ? "hidden"
                                        : "block"
                                    } bg-cyan-700 hover:bg-cyan-800 text-white w-full p-1.5 text-sm font-semibold rounded-lg cursor-pointer mt-2 transition`}
                                  >
                                    Add to Cart
                                  </button>
                                )}
                              </div>
                            </div>
                          </Link>
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  </div>
                )}
              </>
            ) : (
              /* =========================================
                  EMPTY CART
              ========================================= */
              <div className="flex items-center justify-center h-[75%]">
                <div className="flex flex-col gap-2 items-center text-gray-500">
                  <GoInbox className="text-6xl" />

                  <h6 className="text-lg font-semibold">Oops! Cart is Empty</h6>

                  <p className="text-sm">Add some products to your cart</p>
                </div>
              </div>
            )}
          </div>

          {/* =========================================
              FIXED BOTTOM CHECKOUT SECTION
          ========================================= */}
          <div className="absolute bg-white w-full bottom-0 left-0 p-5 space-y-3 border-t border-gray-200 z-30">
            {cartArray.length > 0 ? (
              <>
                {/* Subtotal */}
                <div className="flex justify-between items-center">
                  <h6 className="font-medium">Subtotal</h6>

                  <p className="font-semibold text-cyan-700">
                    Tk. {totalPrice}.00
                  </p>
                </div>

                {/* Checkout */}
                <Link
                  href="/checkout"
                  onClick={closeCartSideBar}
                  className="bg-cyan-700 hover:bg-cyan-800 text-white w-full p-2.5 font-semibold rounded-lg cursor-pointer block text-center transition"
                >
                  Checkout
                </Link>
              </>
            ) : (
              /* Continue Shopping */
              <Link
                href="/"
                onClick={closeCartSideBar}
                className="bg-cyan-700 hover:bg-cyan-800 text-white w-full p-2.5 font-semibold rounded-lg block text-center cursor-pointer transition"
              >
                Continue Shopping
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* =========================================
          SWIPER CUSTOM CSS
      ========================================= */}
      <style jsx global>{`
        .recommended-products-slider {
          width: 100%;
          padding: 0 2px 2px 2px;
        }

        .recommended-products-slider .swiper-button-prev,
        .recommended-products-slider .swiper-button-next {
          width: 26px;
          height: 26px;
          background: rgba(255, 255, 255, 0.95);
          border-radius: 9999px;
          box-shadow: 0 1px 5px rgba(0, 0, 0, 0.15);
        }

        .recommended-products-slider .swiper-button-prev::after,
        .recommended-products-slider .swiper-button-next::after {
          font-size: 13px;
          font-weight: 700;
          color: #087f9c;
        }

        .recommended-products-slider .swiper-button-prev {
          left: 4px;
        }

        .recommended-products-slider .swiper-button-next {
          right: 4px;
        }

        .recommended-products-slider .swiper-button-disabled {
          opacity: 0;
        }
      `}</style>
    </div>
  );
};

export default CartSideBar;
