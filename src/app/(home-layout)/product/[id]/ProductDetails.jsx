"use client";

import AiJewelryTryOnModal from "@/components/AiTryOn/AiJewelryTryOnModal";
import ProductCard from "@/components/HomeComponent/ProductCard";
import {
  useAddToWishLIstMutation,
  useAutoLoginQuery,
  useFevProductQuery,
  useRelatedProductQuery,
} from "@/redux/api/privateQuery";
import { useAppDispatch } from "@/redux/hooks";
import { changeShowCartSideBar } from "@/redux/slice/cartSideBarSlice";
import { addToCart } from "@/utils/cart";
import getProductTopCategoryLink from "@/utils/getCategoryLink";
import getMedia from "@/utils/getMedia";
import pushToDataLayer from "@/utils/pushDatalayer";
import { getAvailableStock, isProductOutOfStock } from "@/utils/stock";
import { message, Skeleton } from "antd";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BsCartPlusFill } from "react-icons/bs";
import { FaCheck, FaEarthAfrica, FaHeart, FaPeopleRoof } from "react-icons/fa6";
import { IoBagSharp } from "react-icons/io5";
import { MdLocalOffer } from "react-icons/md";
import { RiSecurePaymentFill } from "react-icons/ri";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import ProductImg from "./ProductImg";

const ProductDetails = ({ data }) => {
  const [selectedAttribute, setSelectedAttribute] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [showTryOnModal, setShowTryOnModal] = useState(false);
  const { data: relatedProducts, isLoading } = useRelatedProductQuery(
    data?._id,
    {
      skip: !data?._id,
    },
  );
  const [productPrice, setProductPrice] = useState(
    data?.price - data?.discount,
  );
  const dispatch = useAppDispatch();
  const [addWishList] = useAddToWishLIstMutation();
  const [isFavorite, setIsFavorite] = useState(false);
  const { data: fav } = useFevProductQuery();
  const { data: userInfo } = useAutoLoginQuery();
  const router = useRouter();

  useEffect(() => {
    if (fav) {
      setIsFavorite(fav?.products?.some((item) => item?._id === data?._id));
    }
  }, [fav, data]);

  const handleAddToWishList = async () => {
    try {
      if (!userInfo) {
        return router.push("/authentication");
      }
      await addWishList(data?._id).unwrap();
      setIsFavorite(!isFavorite);
      message.success(
        isFavorite ? "Removed from wishlist" : "Added to wishlist",
      );
    } catch (error) {
      console.log("Error adding to wishlist:", error);
    }
  };

  const getPercentage = (value, total) => {
    const result = (value / total) * 100;
    return result.toFixed(0);
  };

  // ✅ একই attribute value আবার ক্লিক করলে সেটা unselect হয়ে যাবে
  const selectAttribute = (attrName, item) => {
    setSelectedAttribute((prev) => {
      const isSameSelected = prev[attrName]?.name === item.name;

      if (isSameSelected) {
        const updated = { ...prev };
        delete updated[attrName];
        return updated;
      }

      return {
        ...prev,
        [attrName]: {
          name: item.name,
          matchValue: item.value,
          extraCharge: item?.extraCharge || 0,
          image: item?.image || "",
        },
      };
    });
  };

  const getAttributes = (name) => data?.attributes?.[name] || [];

  const isActive = (name, value) => selectedAttribute[name]?.name === value;

  const selectedPlain = useMemo(() => {
    return Object.entries(selectedAttribute).reduce((acc, [key, val]) => {
      acc[key] = val.matchValue;
      return acc;
    }, {});
  }, [selectedAttribute]);

  const normalizeAttrs = (attrs = {}) => {
    const out = {};
    if (!attrs || typeof attrs !== "object") return out;
    Object.entries(attrs).forEach(([k, v]) => {
      out[String(k).trim().toLowerCase()] = String(v ?? "").trim().toLowerCase();
    });
    return out;
  };

  const doesAttrMatch = (variantVal, selectedEntry) => {
    if (!selectedEntry) return false;
    const vNorm = String(variantVal ?? "").trim().toLowerCase();
    if (!vNorm) return false;
    const valNorm = String(selectedEntry.matchValue ?? "").trim().toLowerCase();
    const nameNorm = String(selectedEntry.name ?? "").trim().toLowerCase();
    return (valNorm && vNorm === valNorm) || (nameNorm && vNorm === nameNorm);
  };

  // Variant matched purely by color — drives which images are shown.
  // Matches against BOTH color hex value AND color name, and prefers a variant with media.
  const colorMatchedVariant = useMemo(() => {
    if (!data?.variants || data.variants.length === 0) return null;
    const selectedColorObj = selectedAttribute?.color;
    if (!selectedColorObj) return null;

    const colorMatches = data.variants.filter((v) => {
      const vAttrs = normalizeAttrs(v?.attributes);
      return doesAttrMatch(vAttrs.color, selectedColorObj);
    });

    if (colorMatches.length === 0) return null;
    return colorMatches.find((v) => v?.media?.length > 0) || colorMatches[0];
  }, [selectedAttribute, data?.variants]);

  // ✅ Variant matched on whichever attributes the user has ACTUALLY selected
  // Matches against BOTH attribute value AND attribute name (case-insensitive).
  const matchedVariant = useMemo(() => {
    if (!data?.variants || data.variants.length === 0) return null;

    const selectedEntries = Object.entries(selectedAttribute);
    if (selectedEntries.length === 0) return null;

    const candidates = data.variants.filter((v) => {
      const vAttrs = normalizeAttrs(v?.attributes);
      return selectedEntries.every(([key, selObj]) => {
        const kNorm = String(key).trim().toLowerCase();
        if (!(kNorm in vAttrs)) return true;
        return doesAttrMatch(vAttrs[kNorm], selObj);
      });
    });

    if (candidates.length === 0) return null;

    return candidates.reduce((best, curr) => {
      const currAttrs = normalizeAttrs(curr?.attributes);
      const bestAttrs = normalizeAttrs(best?.attributes);
      const currScore =
        selectedEntries.filter(([k]) => String(k).trim().toLowerCase() in currAttrs).length * 2 +
        (curr?.media?.length > 0 ? 1 : 0);
      const bestScore = best
        ? selectedEntries.filter(([k]) => String(k).trim().toLowerCase() in bestAttrs).length * 2 +
          (best?.media?.length > 0 ? 1 : 0)
        : -1;
      return currScore > bestScore ? curr : best;
    }, null);
  }, [selectedAttribute, data?.variants]);

  const baseDisplayMedia =
    colorMatchedVariant?.media?.length > 0
      ? colorMatchedVariant.media
      : matchedVariant?.media?.length > 0
        ? matchedVariant.media
        : data?.media || [];

  // If the selected color has a dedicated `image` assigned in Admin (`AddColor`),
  // make sure it is included and shown immediately!
  const assignedColorImg = selectedAttribute?.color?.image || "";

  const displayMedia = useMemo(() => {
    if (!assignedColorImg) return baseDisplayMedia;
    const exists = baseDisplayMedia.some((m) => m?.name === assignedColorImg);
    if (exists) return baseDisplayMedia;
    return [{ name: assignedColorImg, type: "image/jpeg" }, ...baseDisplayMedia];
  }, [assignedColorImg, baseDisplayMedia]);

  // Determine which image index in `displayMedia` should be active:
  // 1. Assigned color image (from Admin Color picker/upload)
  // 2. Variant media (starts at 0)
  // 3. Color index fallback into product `data.media`
  const selectedColorMediaIndex = useMemo(() => {
    if (assignedColorImg) {
      const assignedIdx = displayMedia.findIndex(
        (m) => m?.name === assignedColorImg,
      );
      if (assignedIdx >= 0) return assignedIdx;
    }

    const hasVariantMedia =
      colorMatchedVariant?.media?.length > 0 || matchedVariant?.media?.length > 0;
    if (hasVariantMedia) return 0;

    const selectedColorName = selectedAttribute?.color?.name;
    if (!selectedColorName) return 0;

    const colors = data?.attributes?.color || [];
    const idx = colors.findIndex((c) => c?.name === selectedColorName);
    if (idx >= 0 && idx < (displayMedia?.length || 0)) {
      return idx;
    }
    return 0;
  }, [
    assignedColorImg,
    colorMatchedVariant,
    matchedVariant,
    selectedAttribute?.color?.name,
    data?.attributes?.color,
    displayMedia,
  ]);

  useEffect(() => {
    if (matchedVariant?.price !== undefined && matchedVariant?.price !== null) {
      setProductPrice(matchedVariant.price - (matchedVariant.discount || 0));
      return;
    }

    let totalPrice = data?.price - data?.discount;
    Object.values(selectedAttribute).forEach((attr) => {
      totalPrice += attr.extraCharge || 0;
    });
    setProductPrice(totalPrice);
  }, [selectedAttribute, matchedVariant, data?.price, data?.discount]);

  // ✅ Stock Out logic
  // - product inactive => out
  // - no variants: product-level stock <= 0 => out
  // - has variants: all variants stock <= 0 => out
  // - selected (matched) variant stock <= 0 => out
  const isVariantOutOfStock =
    !!matchedVariant &&
    matchedVariant.stock !== undefined &&
    matchedVariant.stock !== null &&
    Number(matchedVariant.stock) <= 0;

  const isOutOfStock =
    data?.status !== "active" ||
    isProductOutOfStock(data) ||
    isVariantOutOfStock;

  // Max quantity a customer can order (null => not tracked / unlimited)
  const maxQuantity =
    matchedVariant &&
    matchedVariant.stock !== undefined &&
    matchedVariant.stock !== null
      ? Number(matchedVariant.stock)
      : data?.variants?.length > 0
        ? null
        : getAvailableStock(data);

  // Keep the chosen quantity within available stock
  useEffect(() => {
    if (maxQuantity !== null && maxQuantity > 0 && quantity > maxQuantity) {
      setQuantity(maxQuantity);
    }
  }, [maxQuantity, quantity]);

  const handleBuyOrCart = (action) => {
    try {
      if (isOutOfStock) {
        throw new Error("This product is out of stock");
      }

      Object.keys(data?.attributes || {}).forEach((key) => {
        const attr = data?.attributes[key];
        if (!selectedAttribute[key] && attr?.length > 0) {
          throw new Error(`Please select a ${key} before proceeding.`);
        }
      });

      if (isVariantOutOfStock) {
        throw new Error("Selected variant is out of stock");
      }

      if (maxQuantity !== null && Number(quantity) > maxQuantity) {
        throw new Error(`Only ${maxQuantity} item(s) available in stock`);
      }

      addToCart(dispatch, {
        product: data?._id,
        name: data?.title,
        price: productPrice,
        image:
          displayMedia?.[selectedColorMediaIndex]?.name ||
          displayMedia?.[0]?.name ||
          data?.media?.[0]?.name,
        quantity: quantity,
        color: selectedAttribute.color?.name || "",
        material: selectedAttribute.material?.name || "",
        height: selectedAttribute.height?.name || "",
        size: selectedAttribute.size?.name || "",
        variant: selectedAttribute.variant?.name || "",
        width: selectedAttribute.width?.name || "",
        variantId: matchedVariant?._id || "",
        sku: matchedVariant?.sku || "",
      });

      pushToDataLayer({
        event: "add_to_cart",
        ecommerce: {
          currency: "BDT",
          value: productPrice * quantity,
          items: [
            {
              item_name: data?.title,
              item_id: data?._id,
              price: productPrice,
              currency: "BDT",
              quantity: quantity,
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

  const displayPrice = matchedVariant?.price ?? data?.price;
  const displayDiscount = matchedVariant?.discount ?? data?.discount;
  const hasDiscount = displayDiscount > 0;

  return (
    <div className="p-2 bg-white md:p-3 border w-full overflow-hidden rounded-sm border-gray-200">
      <div className="flex  flex-wrap items-center gap-2 text-xs lg:text-sm text-gray-500">
        {getProductTopCategoryLink(
          data?.category,
          data?.subCategory,
          data?.subSubCategory,
        )}
      </div>

      <div className="flex mt-4 gap-2 lg:gap-8 flex-col lg:flex-row">
        <div className="w-full lg:w-[40%]">
          <ProductImg
            setIsFavorite={setIsFavorite}
            isFavorite={isFavorite}
            handleAddToWishList={handleAddToWishList}
            media={displayMedia}
            activeIndex={selectedColorMediaIndex}
            data={data}
          />
        </div>
        <div className="w-full lg:w-[60%]">
          <div>
            <h1 className="text-lg lg:text-2xl font-bold text-gray-900 leading-snug">
              {data?.title}
            </h1>

            {/* ---- Price block ---- */}
            <div className="flex items-end gap-3 mt-3 mb-1">
              <h3 className="text-3xl font-extrabold text-cyan-700">
                ৳{productPrice}
              </h3>
              {hasDiscount && (
                <h3 className="text-gray-400 text-lg font-medium">
                  <del>৳{displayPrice}</del>
                </h3>
              )}
              {hasDiscount && (
                <span className="text-xs font-semibold bg-red-50 text-red-600 px-2 py-1 rounded-full flex items-center gap-1">
                  <MdLocalOffer className="text-sm" />
                  {getPercentage(displayDiscount, displayPrice)}% OFF
                </span>
              )}
            </div>

            {(maxQuantity !== null || isOutOfStock) && (
              <span
                className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full mt-2 ${
                  !isOutOfStock
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-red-50 text-red-600"
                }`}
              >
                {!isOutOfStock ? `${maxQuantity} in stock` : "Out of stock"}
              </span>
            )}

            <div className="h-px bg-gray-100 my-5" />

            {/* ---- Attribute selectors ---- */}
            <div className="flex flex-row flex-wrap gap-x-8 gap-y-5">
              {["color", "size", "material", "variant", "height", "width"].map(
                (attr) =>
                  getAttributes(attr).length > 0 && (
                    <div key={attr}>
                      <div className="flex items-center gap-2 mb-2.5">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                          {attr}
                        </p>
                        {selectedAttribute[attr]?.name && (
                          <span className="text-xs text-gray-800 font-medium">
                            : {selectedAttribute[attr].name}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {getAttributes(attr).map((item, i) =>
                          attr === "color" ? (
                            <button
                              key={item?._id || i}
                              onClick={() => selectAttribute(attr, item)}
                              title={item.name}
                              className={`relative h-9 w-9 rounded-full flex items-center justify-center transition-all ${
                                isActive(attr, item.name)
                                  ? "ring-2 ring-offset-2 ring-cyan-700"
                                  : "ring-1 ring-offset-2 ring-gray-200 hover:ring-gray-400"
                              }`}
                              style={{ backgroundColor: item.value }}
                            >
                              {isActive(attr, item.name) && (
                                <FaCheck
                                  className={`text-xs ${
                                    isLightColor(item.value)
                                      ? "text-gray-800"
                                      : "text-white"
                                  }`}
                                />
                              )}
                            </button>
                          ) : (
                            <button
                              key={item?._id || i}
                              onClick={() => selectAttribute(attr, item)}
                              className={`px-4 py-1.5 text-sm rounded-md border transition-all font-medium ${
                                isActive(attr, item.name)
                                  ? "bg-cyan-700 text-white border-cyan-700 shadow-sm"
                                  : "bg-white text-gray-700 border-gray-300 hover:border-cyan-700"
                              }`}
                            >
                              {item.value}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  ),
              )}
            </div>

            <div className="h-px bg-gray-100 my-5" />

            {/* ---- Quantity ---- */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">
                Quantity
              </p>
              <div
                className={`inline-flex items-center border border-gray-300 rounded-md select-none overflow-hidden ${
                  isOutOfStock ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <button
                  disabled={isOutOfStock}
                  onClick={() =>
                    setQuantity((q) => (Number(q) > 1 ? Number(q) - 1 : 1))
                  }
                  className="w-9 h-9 flex items-center justify-center text-lg font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  −
                </button>
                <input
                  className="w-12 h-9 text-center outline-none border-x border-gray-300 text-sm font-medium"
                  type="number"
                  min={1}
                  max={maxQuantity ?? undefined}
                  disabled={isOutOfStock}
                  value={quantity}
                  onChange={(e) => {
                    let val = Number(e.target.value);
                    if (!val || val < 1) val = 1;
                    if (maxQuantity !== null && maxQuantity > 0 && val > maxQuantity)
                      val = maxQuantity;
                    setQuantity(val);
                  }}
                />
                <button
                  disabled={
                    isOutOfStock ||
                    (maxQuantity !== null && Number(quantity) >= maxQuantity)
                  }
                  onClick={() =>
                    setQuantity((q) =>
                      maxQuantity !== null && Number(q) >= maxQuantity
                        ? Number(q)
                        : Number(q) + 1,
                    )
                  }
                  className="w-9 h-9 flex items-center justify-center text-lg font-medium text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            </div>

            {/* ---- CTA buttons ---- */}
            {!isOutOfStock ? (
              <div className="flex gap-3 mt-6 flex-wrap">
                <button
                  className="bg-cyan-700 text-white px-6 py-2.5 rounded-md flex items-center gap-2 cursor-pointer hover:bg-cyan-800 transition-colors font-medium shadow-sm"
                  onClick={() => handleBuyOrCart("buy")}
                >
                  <IoBagSharp />
                  Buy Now
                </button>
                <button
                  className="border border-cyan-700 text-cyan-700 px-6 py-2.5 rounded-md flex items-center gap-2 cursor-pointer hover:bg-cyan-700 transition-colors hover:text-white font-medium"
                  onClick={() => handleBuyOrCart("cart")}
                >
                  <BsCartPlusFill />
                  Add to Cart
                </button>
                <button
                  onClick={handleAddToWishList}
                  className={`h-[42px] w-[42px] rounded-md border flex items-center justify-center transition-colors ${
                    isFavorite
                      ? "border-red-200 bg-red-50 text-red-500"
                      : "border-gray-300 text-gray-500 hover:border-red-300 hover:text-red-500"
                  }`}
                >
                  <FaHeart />
                </button>
              </div>
            ) : (
              <div className="mt-6 flex gap-3 flex-wrap items-center">
                {/* ❌ Stock Out — Buy Now / Add to Cart are disabled (not clickable) */}
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Stock Out"
                  className="bg-gray-300 text-gray-500 px-6 py-2.5 rounded-md flex items-center gap-2 cursor-not-allowed font-medium"
                >
                  <IoBagSharp />
                  Buy Now
                </button>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Stock Out"
                  className="border border-gray-300 bg-gray-100 text-gray-400 px-6 py-2.5 rounded-md flex items-center gap-2 cursor-not-allowed font-medium"
                >
                  <BsCartPlusFill />
                  Add to Cart
                </button>
                <button
                  onClick={handleAddToWishList}
                  className={`h-[42px] w-[42px] rounded-md border flex items-center justify-center transition-colors ${
                    isFavorite
                      ? "border-red-200 bg-red-50 text-red-500"
                      : "border-gray-300 text-gray-500 hover:border-red-300 hover:text-red-500"
                  }`}
                >
                  <FaHeart />
                </button>
                <span className="w-full text-sm font-semibold text-red-600">
                  {isVariantOutOfStock && !isProductOutOfStock(data)
                    ? "Selected option is stock out. Please choose another option."
                    : "Stock Out"}
                </span>
              </div>
            )}

            {/* ---- AI Virtual Try-On & AI Saree Matcher buttons ---- */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowTryOnModal(true)}
                className="bg-gradient-to-r from-amber-500 to-teal-700 hover:from-amber-600 hover:to-teal-800 text-white px-5 py-2.5 rounded-md flex items-center gap-2 cursor-pointer font-semibold text-sm shadow-sm transition-all"
              >
                <Sparkles className="w-4 h-4" />
                Try It On with AI
              </button>

              <Link
                href="/ai-saree-stylist"
                className="border border-amber-500/70 bg-amber-50/70 hover:bg-amber-100 text-amber-900 px-4 py-2.5 rounded-md flex items-center gap-2 font-medium text-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                শাড়ির ছবি দিয়ে জুয়েলারি ম্যাচ করুন
              </Link>
            </div>

            <AiJewelryTryOnModal
              open={showTryOnModal}
              onClose={() => setShowTryOnModal(false)}
              product={data}
              mediaList={displayMedia}
              isOutOfStock={isOutOfStock}
              onAddToCart={() => handleBuyOrCart("cart")}
              onBuyNow={() => handleBuyOrCart("buy")}
            />

            {/* ---- Trust badges ---- */}
            <div className="flex flex-col gap-2.5 mt-7 pt-5 border-t border-gray-100">
              <p className="flex items-center gap-2.5 text-sm text-gray-500">
                <FaEarthAfrica className="text-cyan-700" />
                Hassle-free shipping
              </p>
              <p className="flex items-center gap-2.5 text-sm text-gray-500">
                <RiSecurePaymentFill className="text-cyan-700" />
                100% Secured Payment
              </p>
              <p className="flex items-center gap-2.5 text-sm text-gray-500">
                <FaPeopleRoof className="text-cyan-700" />
                Made by the Professionals
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex  gap-8 flex-col lg:flex-row mt-8">
        <div className="w-full lg:w-[60%]">
          <div className="flex items-end gap-6 text-gray-500 border-b border-gray-300 lg:gap-8 text-xs lg:text-sm ">
            <p className="py-3 text-black flex items-center gap-1 border-b-2 border-gray-400 font-semibold">
              Description
            </p>
          </div>
          <p className="whitespace-pre-wrap break-all mt-3 text-sm md:text-base text-gray-600 leading-relaxed">
            {data?.description}
          </p>
          <div className="mt-10 ">
            {data?.media && (
              <div className="grid gap-7">
                {data?.media.map((media, i) => (
                  <Image
                    key={i}
                    height={500}
                    width={500}
                    src={getMedia(media.name)}
                    className="w-full rounded-md"
                    alt=""
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="w-full lg:w-[40%]">
          <p className="text-sm font-semibold text-gray-800 mb-4">
            Related Products
          </p>
          <div className=" grid grid-cols-2 gap-5">
            {isLoading &&
              [...Array(8)].map((_, i) => (
                <Skeleton.Image
                  key={i}
                  active
                  shape="square"
                  style={{ width: "100%", height: "200px" }}
                />
              ))}
            {relatedProducts?.products?.map((product) => (
              <ProductCard item={product} key={product?._id} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ✅ হালকা রঙের উপর check mark গাঢ় রঙে দেখানোর জন্য (যেমন white/antiquewhite এর উপর সাদা icon দেখা যায় না)
function isLightColor(hex) {
  if (!hex || !hex.startsWith("#")) return false;
  const c = hex.substring(1);
  const rgb = parseInt(
    c.length === 3
      ? c
          .split("")
          .map((x) => x + x)
          .join("")
      : c,
    16,
  );
  const r = (rgb >> 16) & 0xff;
  const g = (rgb >> 8) & 0xff;
  const b = rgb & 0xff;
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 180;
}

export default ProductDetails;
