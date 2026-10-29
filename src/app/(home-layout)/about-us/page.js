import React from "react";
import { FaLeaf, FaBaby, FaEye, FaTshirt, FaPlug } from "react-icons/fa";

const features = [
  {
    icon: <FaLeaf className="text-green-500 text-3xl" />,
    title: "Skincare Essentials",
    description: "Nurture your skin naturally with our clean and effective skincare products.",
  },
  {
    icon: <FaBaby className="text-pink-400 text-3xl" />,
    title: "Kids’ Care Products",
    description: "Safe, gentle care for your little ones, crafted with love and safety in mind.",
  },
  {
    icon: <FaEye className="text-cyan-700 text-3xl" />,
    title: "Eyecare Solutions",
    description: "Protect and refresh your eyes with trusted eye health solutions.",
  },
  {
    icon: <FaTshirt className="text-indigo-500 text-3xl" />,
    title: "Fashion Pieces",
    description: "Trendy, comfortable fashion for every age, style, and personality.",
  },
  {
    icon: <FaPlug className="text-yellow-500 text-3xl" />,
    title: "Smart Gadgets",
    description: "Tech essentials that simplify and upgrade your daily lifestyle.",
  },
];

export const metadata = {
  title: "About Us | Brainwave Fashion",
  description: "Discover Brainwave Fashion – where style meets wellness and innovation. Explore skincare, kids care, fashion, and smart gadgets, all in one place.",
};


export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-gray-800 px-4 sm:px-8 md:px-16 py-12">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl sm:text-5xl font-bold mb-6 text-center text-cyan-700">
          About Us | Brainwave Fashion
        </h1>
        <p className="text-lg sm:text-xl text-center mb-10 text-gray-600">
          <strong>Where Style Meets Wellness & Innovation</strong>
        </p>

        <section className="mb-12">
          <p className="text-gray-700 text-lg leading-relaxed">
            Welcome to <strong>Brainwave Fashion</strong> — your one-stop lifestyle destination designed
            for the modern, mindful shopper.
            <br /><br />
            We began our journey with a bold vision: to create more than just a fashion store — a curated space where beauty, care, and convenience come together seamlessly. 
            At Brainwave Fashion, you’ll discover a diverse and thoughtfully selected range of:
          </p>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 mb-16">
          {features.map((item, idx) => (
            <div key={idx} className="p-6 bg-gray-50 rounded-2xl shadow hover:shadow-md transition-all duration-300">
              <div className="mb-4">{item.icon}</div>
              <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
              <p className="text-gray-600">{item.description}</p>
            </div>
          ))}
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4 text-cyan-700">🔹 What We Believe</h2>
          <p className="text-gray-700 mb-4">
            <em>“A beautiful life begins with conscious choices.”</em>
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-700">
            <li>✔ Clean ingredients</li>
            <li>✔ Sustainable options</li>
            <li>✔ Modern design</li>
            <li>✔ Excellent customer service</li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4 text-cyan-700">🔸 Our Promise</h2>
          <p className="text-gray-700 leading-relaxed">
            We are committed to offering you a shopping experience that feels effortless, enjoyable,
            and honest. Whether you&#39;re here to pamper your skin, find the perfect outfit, care for
            your child, or upgrade your gadget game — you’re in the right place.
          </p>
        </section>

        <section className="text-center mt-12">
          <p className="text-xl font-medium text-gray-800 mb-2">Thank you for being part of the Brainwave Fashion family.</p>
          <p className="text-lg text-gray-600">We’re here to grow with you.</p>
          <p className="text-xl font-bold text-cyan-700 mt-4">Stay stylish. Stay smart. Stay conscious.</p>
        </section>
      </div>
    </div>
  );
}
