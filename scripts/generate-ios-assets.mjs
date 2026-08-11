import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "public", "icons", "icon-512.png");
const appIcon = path.join(
  root,
  "ios",
  "App",
  "App",
  "Assets.xcassets",
  "AppIcon.appiconset",
  "AppIcon-512@2x.png",
);
const splashDirectory = path.join(
  root,
  "ios",
  "App",
  "App",
  "Assets.xcassets",
  "Splash.imageset",
);

await fs.access(source);

await sharp(source)
  .resize(1024, 1024)
  .flatten({ background: "#ffffff" })
  .png()
  .toFile(appIcon);

const splashIcon = await sharp(source)
  .resize(900, 900)
  .flatten({ background: "#ffffff" })
  .png()
  .toBuffer();

const splash = await sharp({
  create: {
    width: 2732,
    height: 2732,
    channels: 3,
    background: "#f8fbff",
  },
})
  .composite([{ input: splashIcon, gravity: "centre" }])
  .png()
  .toBuffer();

await Promise.all(
  ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"].map(
    (name) => fs.writeFile(path.join(splashDirectory, name), splash),
  ),
);

console.log("iOS App Store icon and launch images generated.");
