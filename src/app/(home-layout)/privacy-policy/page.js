export const metadata = {
  title: "Privacy Policy | Brainwave Fashion",
  description: "Read the privacy practices of Brainwave Fashion. We care about your data and are committed to transparency, safety, and trust.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-white px-4 sm:px-8 md:px-16 py-12 text-gray-800">
      <div className="max-w-4xl mx-auto space-y-10">
        <h1 className="text-4xl font-bold text-cyan-700 text-center">
          Privacy Policy
        </h1>
        <p className="text-lg text-gray-600 text-center">
          Effective Date: July 6, 2025
        </p>

        <section>
          <h2 className="text-2xl font-semibold mb-2">1. Introduction</h2>
          <p className="text-gray-700 leading-relaxed">
            At Brainwave Fashion, your privacy is important to us. This Privacy Policy outlines how we collect, use, and protect your personal information when you visit or make a purchase from our website.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-2">2. Information We Collect</h2>
          <p className="text-gray-700 leading-relaxed">
            We may collect personal information such as your name, email, phone number, shipping address, and payment details. Additionally, we gather data on browsing behavior through cookies and analytics tools.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-2">3. How We Use Your Information</h2>
          <ul className="list-disc list-inside text-gray-700 space-y-1">
            <li>To process and fulfill orders</li>
            <li>To send transactional or promotional emails</li>
            <li>To improve our products, services, and user experience</li>
            <li>To comply with legal requirements</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-2">4. Data Protection</h2>
          <p className="text-gray-700 leading-relaxed">
            We implement industry-standard security measures to protect your data. However, no method of transmission over the Internet is 100% secure, and we cannot guarantee absolute security.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-2">5. Third-Party Sharing</h2>
          <p className="text-gray-700 leading-relaxed">
            We do not sell or rent your personal information. In some cases, we may share data with trusted partners to provide services such as payment processing, shipping, or analytics.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-2">6. Your Rights</h2>
          <p className="text-gray-700 leading-relaxed">
            You have the right to access, correct, or delete your personal data. You can also opt out of marketing communications at any time.
          </p>
        </section>

        {/* <section>
          <h2 className="text-2xl font-semibold mb-2">7. Contact Us</h2>
          <p className="text-gray-700 leading-relaxed">
            If you have any questions about this Privacy Policy or how your information is handled, feel free to contact us at <a href="mailto:support@brainwavefashion.com" className="text-cyan-700 underline">support@brainwavefashion.com</a>.
          </p>
        </section> */}

        <p className="text-center text-gray-500 text-sm mt-10">
          © 2025 Brainwave Fashion. All rights reserved.
        </p>
      </div>
    </main>
  );
}
