const fs=require("fs"),path=require("path");
const dist="dist/assets";const files=fs.readdirSync(dist);
const css=fs.readFileSync(path.join(dist,files.find(f=>f.endsWith(".css"))),"utf8");
const js=fs.readFileSync(path.join(dist,files.find(f=>f.endsWith(".js"))),"utf8").replace(/<\/script/gi,"<\\/script");
const font='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap">';
// Gộp dist/ (sau npm run build) thành 1 file HTML cho Claude artifact: node scripts/bundle-artifact.cjs out.html
fs.writeFileSync(process.argv[2],`<title>Gym Plan</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n${font}\n<style>${css}</style>\n<div id="root"></div>\n<script type="module">${js}</script>\n`);
