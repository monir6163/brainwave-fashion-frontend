"use client";

import getMedia from "@/utils/getMedia";
import { Play, Star, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

const apiUrl = process.env.NEXT_PUBLIC_BASE_URL;
const PAGE_SIZE = 10;

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={16}
          className={
            i < rating
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          }
        />
      ))}
    </div>
  );
}

function ReviewMedia({ review, onOpen }) {
  const imageUrl = getMedia(review.image);
  const videoUrl = getMedia(review.video);

  if (imageUrl != null) {
    return (
      <button
        type="button"
        onClick={() =>
          onOpen({ type: "image", url: imageUrl, name: review.name })
        }
        className="relative mb-3 h-44 w-full cursor-zoom-in overflow-hidden rounded-xl bg-gray-100"
      >
        <Image
          src={imageUrl}
          alt={review.name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </button>
    );
  }

  if (videoUrl != null) {
    return (
      <button
        type="button"
        onClick={() =>
          onOpen({ type: "video", url: videoUrl, name: review.name })
        }
        className="relative mb-3 h-44 w-full cursor-zoom-in overflow-hidden rounded-xl bg-gray-900"
      >
        <video
          src={videoUrl}
          className="h-full w-full object-cover"
          muted
          loop
          playsInline
          onMouseEnter={(e) => e.currentTarget.play()}
          onMouseLeave={(e) => {
            e.currentTarget.pause();
            e.currentTarget.currentTime = 0;
          }}
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-lg">
            <Play size={18} className="ml-0.5 fill-gray-900 text-gray-900" />
          </div>
        </div>
      </button>
    );
  }

  return null;
}

function ReviewCard({ review, onOpenMedia }) {
  const initial = review.name?.charAt(0).toUpperCase();

  return (
    <div className="group flex flex-col rounded-xl border border-gray-100 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:rounded-2xl sm:p-4">
      <ReviewMedia review={review} onOpen={onOpenMedia} />

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-sm font-semibold text-white sm:h-10 sm:w-10 sm:text-base">
          {initial}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-gray-900 sm:text-base">
            {review.name}
          </h3>
          <StarRating rating={review.rating} />
        </div>
      </div>

      {review.text && (
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-gray-600 sm:mt-3 sm:line-clamp-4 sm:text-sm">
          {review.text}
        </p>
      )}
    </div>
  );
}

function ReviewSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-gray-100 bg-white p-3 sm:rounded-2xl sm:p-4">
      <div className="mb-3 h-44 w-full rounded-xl bg-gray-200" />
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="h-8 w-8 rounded-full bg-gray-200 sm:h-10 sm:w-10" />
        <div className="flex-1">
          <div className="h-3 w-24 rounded bg-gray-200" />
          <div className="mt-2 h-3 w-16 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

function MediaLightbox({ media, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!media) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        aria-label="Close"
      >
        <X size={22} />
      </button>

      <div
        className="relative max-h-[85vh] w-full max-w-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {media.type === "image" ? (
          <div className="relative h-[85vh] w-full">
            <Image
              src={media.url}
              alt={media.name}
              fill
              className="object-contain"
              sizes="100vw"
            />
          </div>
        ) : (
          <video
            src={media.url}
            className="max-h-[85vh] w-full rounded-lg"
            controls
            autoPlay
            playsInline
          />
        )}
      </div>
    </div>
  );
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [openMedia, setOpenMedia] = useState(null);

  const fetchReviews = async (pageNum, append = false) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const res = await fetch(
        `${apiUrl}/customer-review?page=${pageNum}&limit=${PAGE_SIZE}`,
      );

      if (!res.ok) throw new Error("Failed to load reviews");

      const data = await res.json();

      setReviews((prev) =>
        append ? [...prev, ...data.reviews] : data.reviews,
      );
      setHasMore(data.pagination.hasMore);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to load reviews. Please try again later.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchReviews(1, false);
  }, []);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchReviews(nextPage, true);
  };

  return (
    <section className="mx-auto max-w-7xl px-1 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Customer Reviews
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          See what our customers are saying
        </p>
      </div>

      {error && (
        <p className="mb-6 text-center text-sm text-red-500">{error}</p>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: PAGE_SIZE }).map((_, i) => (
            <ReviewSkeleton key={i} />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-center text-sm text-gray-500">No reviews yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {reviews.map((review) => (
            <ReviewCard
              key={review._id}
              review={review}
              onOpenMedia={setOpenMedia}
            />
          ))}
        </div>
      )}

      {hasMore && (
        <div className="mt-10 flex justify-center">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="rounded-full bg-gray-900 px-8 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-gray-800 hover:shadow-md active:scale-95 disabled:opacity-60"
          >
            {loadingMore ? "Loading..." : "Load More Reviews"}
          </button>
        </div>
      )}

      <MediaLightbox media={openMedia} onClose={() => setOpenMedia(null)} />
    </section>
  );
}
