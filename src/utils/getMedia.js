const getMedia = (path) => {
  if (!path) return null;

  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.BASE_URL ||
    "http://localhost:5221/api/v1";

  if (/^https?:\/\//i.test(path) || path.startsWith("/")) {
    return path;
  }

  return `${baseUrl.replace(/\/$/, "")}/api/v1/media?name=${encodeURIComponent(path)}`;
};

export default getMedia;
