import { resolve } from "node:path";
import sharp from "sharp";

const fontfile = resolve(
  "node_modules/@expo-google-fonts/noto-sans-sc/700Bold/NotoSansSC_700Bold.ttf",
);

async function lettering(
  value: string,
  size: number,
  color: string,
  height: number,
) {
  const escaped = value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const text = await sharp({
    text: {
      text: `<span foreground="${color}">${escaped}</span>`,
      font: `Noto Sans SC Bold ${size}`,
      fontfile,
      rgba: true,
      width: size === 76 && value.length > 9 ? 570 : 735,
      wrap: "word-char",
      spacing: 12,
    },
  })
    .png()
    .toBuffer();
  return sharp(text)
    .resize(735, height, { fit: "inside", withoutEnlargement: true })
    .toBuffer({ resolveWithObject: true });
}

export async function cover(title: string, caption: string, article: boolean) {
  const heading = await lettering(title, 76, "#111729", 258);
  const brand = await lettering(
    article ? "Hakliu  /  技术手记" : "Hakliu",
    36,
    "#244aff",
    50,
  );
  const label = await lettering(caption, 27, "#3f5070", 64);
  const art = await sharp(
    article ? "public/images/orbit-1.webp" : "public/images/avatar.webp",
  )
    .resize(395, 440, { fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });
  const png = await sharp({
    create: { width: 1200, height: 630, channels: 3, background: "#f4f5f8" },
  })
    .composite([
      { input: brand.data, left: 64, top: 62 },
      {
        input: heading.data,
        left: 64,
        top: 315 - Math.round(heading.info.height / 2),
      },
      { input: label.data, left: 64, top: 514 },
      {
        input: art.data,
        left: 990 - Math.round(art.info.width / 2),
        top: 315 - Math.round(art.info.height / 2),
      },
    ])
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
