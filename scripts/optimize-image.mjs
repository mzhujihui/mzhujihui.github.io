import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

export function parseOptions(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      "max-width": { type: "string", default: "1400" },
      quality: { type: "string", default: "84" },
      format: { type: "string" },
      out: { type: "string" },
    },
  });
  if (positionals.length !== 1 || !positionals[0]) {
    throw new Error("用法：npm run optimize:img -- 图片或目录 [--max-width 1400] [--quality 84] [--format webp|jpg] [--out 路径]");
  }
  const maxWidth = Number(values["max-width"]);
  const quality = Number(values.quality);
  if (!Number.isSafeInteger(maxWidth) || maxWidth < 1) throw new Error("--max-width 需要正整数");
  if (!Number.isInteger(quality) || quality < 1 || quality > 100) throw new Error("--quality 需要 1–100 的整数");
  if (values.format !== undefined && !["webp", "jpg"].includes(values.format)) {
    throw new Error("--format 仅支持 webp 或 jpg");
  }
  return { input: positionals[0], maxWidth, quality, format: values.format, out: values.out };
}

function run(command, args) {
  const { error, status, stdout, stderr } = spawnSync(command, args, { encoding: "utf8" });
  if (error) throw error;
  if (status !== 0) throw new Error(stderr.trim() || command + " 执行失败");
  return stdout + stderr;
}

function dimensions(file, hasSips) {
  const match = hasSips
    ? run("sips", ["-g", "pixelWidth", "-g", "pixelHeight", file]).match(/pixelWidth: (\d+)\s+pixelHeight: (\d+)/)
    : run("cwebp", ["-m", "0", "-q", "0", file]).match(/Dimension:\s+(\d+) x (\d+)/);
  if (!match) throw new Error("无法读取图片尺寸：" + file);
  return [Number(match[1]), Number(match[2])];
}

function main({ input, maxWidth, quality, format, out }) {
  const source = path.resolve(input);
  const batch = fs.statSync(source).isDirectory();
  const files = batch
    ? fs.readdirSync(source, { withFileTypes: true })
      .filter((item) => item.isFile() && /\.(jpe?g|png|webp|tiff?)$/i.test(item.name))
      .map((item) => path.join(source, item.name))
    : [source];
  if (!files.length) throw new Error("目录内未找到 JPEG、PNG、WebP 或 TIFF 图片");

  const hasWebp = spawnSync("cwebp", ["-version"]).status === 0;
  const hasSips = spawnSync("sips", ["--version"]).status === 0;
  const destination = path.resolve(out || path.join(batch ? source : path.dirname(source), "optimized"));
  const asFile = !batch && out && /\.(jpe?g|webp)$/i.test(out)
    && !fs.statSync(destination, { throwIfNoEntry: false })?.isDirectory();
  const extension = asFile ? path.extname(out).slice(1).toLowerCase().replace("jpeg", "jpg") : undefined;
  format ??= extension || (hasWebp ? "webp" : "jpg");
  if (extension && extension !== format) throw new Error("--out 扩展名与 --format 不一致");
  if (format === "webp" && !hasWebp) throw new Error("指定 WebP 输出需要 cwebp，去掉格式限制可自动回退到 JPG");
  if (format === "jpg" && !hasSips) throw new Error("JPG 输出需要 macOS sips，或安装 cwebp 后输出 WebP");
  if (!hasWebp) console.log("未找到 cwebp，使用 macOS sips 输出 JPG。");

  for (const file of files) {
    const target = asFile ? destination : path.join(destination, path.parse(file).name + "." + format);
    if (fs.existsSync(target)) throw new Error("输出已存在，未覆盖：" + target + "，请用 --out 指定新路径");
    const [width, height] = dimensions(file, hasSips);
    const before = fs.statSync(file).size;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (format === "webp") {
      const resize = width > maxWidth ? ["-resize", String(maxWidth), "0"] : [];
      run("cwebp", ["-q", String(quality), ...resize, file, "-o", target]);
    } else {
      const resize = width > maxWidth ? ["--resampleWidth", String(maxWidth)] : [];
      run("sips", ["-s", "format", "jpeg", "-s", "formatOptions", String(quality), ...resize, file, "--out", target]);
    }
    const originalFormat = path.extname(file).slice(1).toLowerCase().replace("jpeg", "jpg");
    if (width <= maxWidth && originalFormat === format && fs.statSync(target).size >= before) {
      fs.copyFileSync(file, target);
      console.log("重编码未减小体积，保留原图副本。");
    }
    const [w, h] = dimensions(target, hasSips);
    const after = fs.statSync(target).size;
    const change = (1 - after / before) * 100;
    console.log(`${path.basename(file)} → ${target}`);
    console.log(
      `  ${width}×${height} (${(before / 1024).toFixed(1)} KiB) → ${w}×${h} (${(after / 1024).toFixed(1)} KiB)，` +
      `${change >= 0 ? "节省" : "增加"} ${Math.abs(change).toFixed(1)}%`,
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(parseOptions(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
