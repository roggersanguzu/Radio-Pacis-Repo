import mongoose from "mongoose";
process.loadEnvFile(".env");
try {
  process.loadEnvFile(".env.local");
} catch {}
await mongoose.connect(process.env.MONGODB_URI, {
  dbName: process.env.MONGODB_DB_NAME || "radio_pacis",
  serverSelectionTimeoutMS: 15000,
});
const content = mongoose.connection.db.collection("contents");
const featured = await content
  .find({ image: /^https?:\/\// })
  .project({ _id: 0, slug: 1, type: 1, image: 1, "metadata.sourceImageUrl": 1 })
  .toArray();
const inline = await content
  .find({ "metadata.rawHtml": /res\.cloudinary\.com/ })
  .project({ _id: 0, slug: 1, type: 1, "metadata.rawHtml": 1 })
  .toArray();
const urls = [
  ...new Set(
    inline.flatMap((document) =>
      [
        ...String(document.metadata?.rawHtml || "").matchAll(
          /https?:\/\/res\.cloudinary\.com\/[^\"'\s<]+/g,
        ),
      ].map((match) => match[0]),
    ),
  ),
];
const allRich = await content
  .find({ "metadata.rawHtml": /<img/i })
  .project({ "metadata.rawHtml": 1 })
  .toArray();
const remoteImageUrls = [
  ...new Set(
    allRich.flatMap((document) =>
      [
        ...String(document.metadata?.rawHtml || "").matchAll(
          /<img[^>]+src=["'](https?:\/\/[^"']+)/gi,
        ),
      ].map((match) => match[1]),
    ),
  ),
];
console.log(
  JSON.stringify(
    {
      featured,
      inlineUrlCount: urls.length,
      inlineUrls: urls,
      allRemoteInlineImageCount: remoteImageUrls.length,
      remoteImageDomains: [
        ...new Set(remoteImageUrls.map((url) => new URL(url).hostname)),
      ],
      remoteImageUrls,
    },
    null,
    2,
  ),
);
await mongoose.disconnect();
