import { mkdir, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

export async function imageVariants(publicDir) {
  const images = join(publicDir, "images");
  const output = join(images, "resized");
  await mkdir(output, { recursive: true });
  async function resize(file, width) {
    const source = join(images, file + ".webp");
    const target = join(output, `${file.split("/").pop()}-${width}.webp`);
    const cached = await stat(target).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
    if (cached && cached.mtimeMs >= (await stat(source)).mtimeMs) return;
    await sharp(source)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 86 })
      .toFile(target);
  }
  await resize("avatar", 576);
  await resize("avatar", 768);
  await resize("avatar", 384);
  for (const name of ["orbit-0", "orbit-1", "orbit-2", "orbit-3"])
    await resize(name, 144);
  for (const name of await readdir(join(images, "life"))) {
    if (name.endsWith("-preview.webp"))
      await resize("life/" + name.slice(0, -5), 256);
  }
}
