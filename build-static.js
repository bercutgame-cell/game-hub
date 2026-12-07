const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const root = __dirname;
const out = path.join(root, "dist");
const gameImages = [
  ["4050E577-1462-49C1-AE1B-7F39E2A042AF.png", "game-aviator.jpg"],
  ["7DC1EFC9-273A-4CBB-B5F5-6EA64064C98D.png", "game-falling-pickaxe.jpg"],
  ["6C8BC42B-9072-4DB2-926A-9C387455FD7A.png", "game-tower-rush.jpg"],
  ["4A86C68E-92E4-408C-937D-2E3E3F9BE2D5.png", "game-avia-masters-2.jpg"]
];

async function copyPublicFiles(dir, relative = "") {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", "dist"].includes(entry.name)) continue;
    const source = path.join(dir, entry.name);
    const rel = path.join(relative, entry.name);
    const target = path.join(out, rel);
    if (entry.isDirectory()) {
      fs.mkdirSync(target, { recursive: true });
      await copyPublicFiles(source, rel);
    } else if (entry.name !== "build-static.js") {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
    }
  }
}

async function main() {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  await copyPublicFiles(root);

  const assets = path.join(out, "assets");
  fs.mkdirSync(assets, { recursive: true });

  for (const [sourceName, outputName] of gameImages) {
    const source = path.join(root, sourceName);
    if (!fs.existsSync(source)) throw new Error("Missing original artwork: " + sourceName);
    const output = path.join(assets, outputName);
    await sharp(source)
      .rotate()
      .resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 94, mozjpeg: true, progressive: true, chromaSubsampling: "4:4:4" })
      .toFile(output);
    const size = fs.statSync(output).size;
    console.log(outputName + ": " + size + " bytes");
  }

  const heroSource = path.join(root, "64536265-CF44-4427-815D-CF81D2346666.png");
  if (fs.existsSync(heroSource)) {
    const heroOutput = path.join(assets, "hero-banner.jpg");
    await sharp(heroSource)
      .rotate()
      .resize({ width: 1800, withoutEnlargement: true })
      .jpeg({ quality: 92, mozjpeg: true, progressive: true, chromaSubsampling: "4:4:4" })
      .toFile(heroOutput);
    console.log("hero-banner.jpg: " + fs.statSync(heroOutput).size + " bytes");
  }
  console.log("GAME HUB static build complete.");
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
