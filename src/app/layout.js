import CartSideBar from "@/components/CartSideBar/CartSideBar";
import PixelTracker from "@/components/PixelTracker";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { Ubuntu } from "next/font/google";
import "./globals.css";
import StoreProvider from "./StoreProvider";

const ubuntu = Ubuntu({
  variable: "--font-ubuntu",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export async function generateMetadata({ params }, parent) {
  const description =
    "Brainwave Fashion, cosmetics online BD, skincare products Bangladesh, beauty products, cheap cosmetics, best price skincare, makeup items, organic skincare, fashion store BD, affordable cosmetics, hair care products, body lotion, face cream, beauty shop online".slice(
      0,
      160,
    );
  const title = "Brainwave Fashion - Best Deals On Kashmiri Jewelry";

  const metadata = {
    metadataBase: new URL("https://www.brainwavefashion.com"),
    title: title,
    description: description,
    keywords: [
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
      metadataBase: new URL("https://www.brainwavefashion.com"),
      title: title,
      description: description,
      url: "https://www.brainwavefashion.com",
      siteName: "Brainwave Fashion",
      type: "website",
      images: [
        {
          url: "/logo.png",
          width: 1200,
          height: 630,
          alt: "Brainwave Fashion OpenGraph Image",
        },
      ],
    },

    twitter: {
      metadataBase: new URL("https://www.brainwavefashion.com"),
      card: "summary_large_image",
      title: title,
      description: description,
      site: "@BrainwaveFashion",
      creator: "@BrainwaveFashion",
      images: [
        {
          url: "https://www.brainwavefashion.com/logo.png",
          alt: "Brainwave Fashion Twitter Image",
        },
      ],
    },

    alternates: {
      canonical: "https://www.brainwavefashion.com",
    },
  };

  return metadata;
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?                         
              n.callMethod.apply(n,arguments):n.queue.push   
              (arguments)}; if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!
              0;n.version='2.0';n.queue=[];t=b.createElement(e);
              t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,
              'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '1414969566352183');
              fbq('track', 'PageView');
            `,
          }}
        />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=1414969566352183&ev=
            PageView&noscript=1"
          />
        </noscript>
      </head>
      <body className={`${ubuntu.variable} antialiased`}>
        <iframe
          src="https://www.googletagmanager.com/ns.html?id=GTM-5MFBP5ST"
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
        ></iframe>
        <PixelTracker />
        <StoreProvider>
          <AntdRegistry>
            {children}
            <CartSideBar />
          </AntdRegistry>
        </StoreProvider>
      </body>
    </html>
  );
}
