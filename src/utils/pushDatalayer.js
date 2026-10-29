const pushToDataLayer = (data) => {
  if (typeof window === "undefined") return;

  window.dataLayer = window.dataLayer || [];

  window.dataLayer.push(data);

  // console.log("DataLayer Event:", data);
};

export default pushToDataLayer;
