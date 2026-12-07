const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const root = __dirname;
const out = path.join(root, "dist");
const gameImages = [
  ["4050E577-1462-49C1-AE1B-7F39E2A042AF.png", "game-aviator.jpg"],
  ["7DC1EFC9-273A-4CBB-B5F5-6EA64064C98D.png", "game-falling-pickaxe.jpg"],
  ["6C8BC42B-9072-4DB2-926A-9C387455FD7A.png", "game-tower-rush.jpg"],
  ["4A86C68E-92E4-408C-937D-2E3E3F9BE2D5.png", "game-avia-masters-2.jpg"],
  ["assets/IMG_0966.webp", "game-subway-surfers.jpg"]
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

  // Fetch the latest artwork uploaded through the GAME HUB admin panel.
  const subwayResponse = await fetch("https://raw.githubusercontent.com/bercutgame-cell/game-hub-content/main/uploads/1796671702924-6d2437df.webp", { cache: "no-store" });
  if (!subwayResponse.ok) throw new Error("Unable to download uploaded Subway Surfers artwork: HTTP " + subwayResponse.status);
  const subwayBytes = Buffer.from(await subwayResponse.arrayBuffer());
  if (subwayBytes.length < 1000 || subwayBytes.toString("ascii", 0, 4) !== "RIFF" || subwayBytes.toString("ascii", 8, 12) !== "WEBP") {
    throw new Error("Uploaded Subway Surfers artwork is not a valid WEBP image");
  }
  fs.writeFileSync(path.join(assets, "subway-upload.webp"), subwayBytes);
  console.log("subway-upload.webp: " + subwayBytes.length + " bytes");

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

  const heroSource = path.join(root, "1B5BFF0D-D966-44E5-8667-9BDDBD607FC3.png");
  const sportsSource = path.join(root, "E90F3C8E-5CD0-42DF-B859-7AFCAABC95B0.png");
  for (const [source, outputName] of [[heroSource, "hero-banner.webp"], [path.join(root, "64536265-CF44-4427-815D-CF81D2346666.png"), "hero-previous.webp"], [sportsSource, "sports-banner.webp"]]) {
    if (!fs.existsSync(source)) throw new Error("Missing banner artwork: " + path.basename(source));
    const output = path.join(assets, outputName);
    await sharp(source).rotate().resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 90, effort: 5, smartSubsample: true }).toFile(output);
    console.log(outputName + ": " + fs.statSync(output).size + " bytes");
  }
  console.log("GAME HUB static build complete.");
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
