import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const svgPath = path.join(root, "android", "icon-source.svg");
const resDir = path.join(root, "android", "app", "src", "main", "res");
const iconSvg = await fs.readFile(svgPath);

const densities = [
  ["mipmap-mdpi", 48],
  ["mipmap-hdpi", 72],
  ["mipmap-xhdpi", 96],
  ["mipmap-xxhdpi", 144],
  ["mipmap-xxxhdpi", 192],
];

await fs.mkdir(path.join(resDir, "drawable-nodpi"), { recursive: true });
await sharp(iconSvg)
  .resize(512, 512)
  .png()
  .toFile(path.join(resDir, "drawable-nodpi", "ic_launcher.png"));

await sharp(iconSvg)
  .resize(432, 432)
  .extend({
    top: 40,
    bottom: 40,
    left: 40,
    right: 40,
    background: { r: 29, g: 78, b: 216, alpha: 0 },
  })
  .png()
  .toFile(path.join(resDir, "drawable-nodpi", "ic_launcher_foreground.png"));

await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: "#1d4ed8",
  },
})
  .png()
  .toFile(path.join(resDir, "drawable-nodpi", "ic_launcher_background.png"));

for (const [directory, size] of densities) {
  const targetDir = path.join(resDir, directory);

  await fs.mkdir(targetDir, { recursive: true });
  await sharp(iconSvg).resize(size, size).png().toFile(path.join(targetDir, "ic_launcher.png"));
  await sharp(iconSvg).resize(size, size).png().toFile(path.join(targetDir, "ic_launcher_round.png"));
}
