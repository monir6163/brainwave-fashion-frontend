const LandingOrderNow = ({ setSeeAttributeModal }) => {
  return (
  <div className="flex justify-center">
      <button
      onClick={() => setSeeAttributeModal(true)}
      className="bg-green-600 mt-3 animate-bounce font-semibold text-white py-2 px-5 rounded-full md:text-xl"
    >
      অর্ডার করুন
    </button>
  </div>
  );
};

export default LandingOrderNow;
