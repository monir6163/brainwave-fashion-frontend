import getMedia from "@/utils/getMedia";
import ProductDetails from "./ProductDetails";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;
const fetchProductDetails = async (id) => {
  try {
    const response = await fetch(`${BASE_URL}/api/v1/product/detail/${id}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store", // if you want fresh data per request
    });
    if (!response.ok) throw new Error("Failed to fetch product details");
    return await response.json();
  } catch (error) {
    console.error("Error fetching product details:", error);
    return null;
  }
};

export async function generateMetadata({ params }) {
  const { id } = await params;

  const data = await fetchProductDetails(id);

  const title = `${data?.title || "Product"} - Brainwave Fashion`;

  const description = data?.description
    ? data.description.slice(0, 160)
    : "Shop quality fashion and beauty products from Brainwave Fashion.";

  const link = `https://www.brainwavefashion.com/product/${id}`;

  const firstMediaName = data?.media?.[0]?.name;

  const imageLink = firstMediaName ? await getMedia(firstMediaName) : null;

  const metadata = {
    title,
    description,

    keywords: [
      ...(Array.isArray(data?.tags) ? data.tags : []),
      "Brainwave Fashion",
      "buy cosmetics online Bangladesh",
      "skincare products BD",
      "best cosmetics shop BD",
      "affordable skincare Bangladesh",
      "online beauty products BD",
      "cheap makeup BD",
      "fashion accessories online BD",
      "original cosmetics Bangladesh",
      "best skincare brand BD",
    ],

    authors: [
      {
        name: "Brainwave Fashion",
        url: "https://www.brainwavefashion.com",
      },
    ],

    robots: "index, follow",

    openGraph: {
      title,
      description,
      url: link,
      siteName: "Brainwave Fashion",
      type: "website",

      ...(imageLink
        ? {
            images: [
              {
                url: imageLink,
                width: 1200,
                height: 630,
                alt: title,
              },
            ],
          }
        : {}),
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: "@BrainwaveFashion",
      creator: "@BrainwaveFashion",

      ...(imageLink
        ? {
            images: [
              {
                url: imageLink,
                alt: title,
              },
            ],
          }
        : {}),
    },

    alternates: {
      canonical: link,
    },
  };

  return metadata;
}

const page = async ({ params }) => {
  const { id } = await params;
  const data = await fetchProductDetails(id);
  if (!data || !data._id || data?.status === "inactive") {
    return (
      <div className="flex items-center justify-center h-screen">
        <h1 className="text-2xl font-bold text-gray-800">
          This product is currently unavailable.
        </h1>
      </div>
    );
  }
  return (
    <div>
      <ProductDetails data={data} />
    </div>
  );
};

export default page;
