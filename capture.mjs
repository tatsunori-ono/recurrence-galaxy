import { chromium } from "playwright";
import { execSync } from "child_process";
import { mkdirSync, rmSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dir = dirname(fileURLToPath(import.meta.url));
const framesDir = join(__dir, "_frames");
const outGif = join(__dir, "demo.gif");

const WIDTH = 640;
const HEIGHT = 360;
const FPS = 15;
const DURATION_S = 6;
const TOTAL_FRAMES = FPS * DURATION_S;

rmSync(framesDir, { recursive: true, force: true });
mkdirSync(framesDir);

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });

await page.goto(`file://${join(__dir, "recurrence-galaxy.html")}`);
// wait for Three.js to boot and first frame to render
await page.waitForTimeout(2000);

// restart the draw so we capture from the beginning
await page.keyboard.press("Space");
await page.waitForTimeout(100);

for (let i = 0; i < TOTAL_FRAMES; i++) {
  const padded = String(i).padStart(4, "0");
  await page.screenshot({ path: join(framesDir, `frame_${padded}.png`) });
  await page.waitForTimeout(1000 / FPS);
}

await browser.close();

// stitch into GIF with ffmpeg
execSync(
  `ffmpeg -y -framerate ${FPS} -i "${framesDir}/frame_%04d.png" ` +
  `-vf "fps=${FPS},scale=${WIDTH}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer" ` +
  `"${outGif}"`,
  { stdio: "inherit" }
);

// clean up frames
rmSync(framesDir, { recursive: true, force: true });

console.log(`Done → ${outGif}`);
