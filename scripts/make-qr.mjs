// node scripts/make-qr.mjs https://your-site.pages.dev YOURKEY  -> qr.svg
import {writeFileSync} from "node:fs";
import qrcode from "../public/qr.mjs";
const [site,key]=process.argv.slice(2);
if(!site||!key){console.error("Usage: node scripts/make-qr.mjs <site> <key>");process.exit(1)}
const q=qrcode(0,"M");q.addData(`${site.replace(/\/$/,"")}/?k=${key}`);q.make();
writeFileSync("qr.svg",q.createSvgTag({cellSize:10,margin:4}));console.log("Wrote qr.svg");
