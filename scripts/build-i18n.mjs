import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DICT, META, LD } from "./i18n-dict.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const masterPath = path.join(ROOT, "index.html");
const masterHtml = fs.readFileSync(masterPath, "utf8");

function escAttr(s) {
  return String(s)
    .replace(/&(?!(amp|lt|gt|quot|#39);)/g, "&amp;")
    .replace(/"/g, "&quot;");
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripTags(s) {
  return String(s)
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');
}

function collectMasterKeys(html) {
  const textKeys = new Set();
  const attrKeys = new Set();

  for (const m of html.matchAll(/\sdata-i18n="([^"]+)"/g)) {
    textKeys.add(m[1]);
  }
  for (const m of html.matchAll(/\sdata-i18n-attr="([^"]+)"/g)) {
    for (const pair of m[1].split(";")) {
      const trimmed = pair.trim();
      if (!trimmed) continue;
      const [, key] = trimmed.split(":").map((x) => x.trim());
      if (key) attrKeys.add(key);
    }
  }
  return { textKeys: [...textKeys], attrKeys: [...attrKeys] };
}

function buildJsonLd(lang) {
  const l = LD[lang];
  const d = DICT[lang];
  const faqIndices = [1, 2, 3, 4, 5, 6];
  const obj = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://fluvo.org/#organization",
        name: "FLUVO Studio",
        alternateName: "FLUVO.ORG",
        url: "https://fluvo.org/",
        logo: {
          "@type": "ImageObject",
          url: "https://fluvo.org/assets/img/logo/fluvo_avatar_redes_1024.png"
        },
        email: "robertmoya217@gmail.com",
        telephone: "+584242220172"
      },
      {
        "@type": "ProfessionalService",
        "@id": "https://fluvo.org/#service",
        name: l.serviceName,
        url: `https://fluvo.org/${lang}/`,
        image: "https://fluvo.org/assets/img/logo/fluvo_avatar_redes_1024.png",
        provider: { "@id": "https://fluvo.org/#organization" },
        areaServed: "Worldwide",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: l.catalogName,
          itemListElement: [
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "FLUVO Showcase 3D",
                description: l.offer1Desc
              }
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "FLUVO Flagship Enterprise",
                description: l.offer2Desc
              }
            }
          ]
        }
      },
      {
        "@type": "FAQPage",
        "@id": `https://fluvo.org/${lang}/#faq`,
        mainEntity: faqIndices.map((n) => ({
          "@type": "Question",
          name: stripTags(d[`faq${n}q`]),
          acceptedAnswer: {
            "@type": "Answer",
            text: stripTags(d[`faq${n}a`])
          }
        }))
      }
    ]
  };
  return JSON.stringify(obj, null, 2);
}

const { textKeys, attrKeys } = collectMasterKeys(masterHtml);
const langs = Object.keys(DICT);

// Validate dictionary completeness upfront
for (const lang of langs) {
  const d = DICT[lang];
  for (const k of [...textKeys, ...attrKeys]) {
    if (typeof d[k] !== "string") {
      console.error(`[build-i18n] Missing key "${k}" for language "${lang}"`);
      process.exit(1);
    }
  }
}

for (const lang of langs) {
  const m = META[lang];
  const d = DICT[lang];
  let out = masterHtml;

  // 1. <html lang="...">
  out = out.replace('<html lang="es">', `<html lang="${lang}">`);

  // 2. Meta & canonical
  out = out
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escAttr(m.title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${escAttr(m.description)}$2`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, `$1https://fluvo.org/${lang}/$2`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/, `$1https://fluvo.org/${lang}/$2`)
    .replace(/(<meta\s+property="og:locale"\s+content=")[^"]*(")/, `$1${m.ogLocale}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${escAttr(m.ogTitle)}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${escAttr(m.ogDescription)}$2`)
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/, `$1${escAttr(m.twitterTitle)}$2`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, `$1${escAttr(m.twitterDescription)}$2`);

  // 3. Replace data-i18n="key" element contents
  let textCount = 0;
  for (const key of textKeys) {
    if (!(key in d)) throw new Error(`[build-i18n] Missing key "${key}" in ${lang}`);
    const re = new RegExp(`(<([a-zA-Z0-9]+)\\b[^>]*\\sdata-i18n="${escapeRegex(key)}"[^>]*>)([\\s\\S]*?)(<\\/\\2>)`, "g");
    let matched = false;
    out = out.replace(re, (_, open, _tag, _body, close) => {
      matched = true;
      textCount++;
      return `${open}${d[key]}${close}`;
    });
    if (!matched) throw new Error(`[build-i18n] Regex failed to match key "${key}" in index.html`);
  }

  // 4. Replace data-i18n-attr="attr1:key1;attr2:key2" in opening tags
  let attrCount = 0;
  out = out.replace(/<[a-zA-Z0-9]+\b[^>]*\sdata-i18n-attr="([^"]+)"[^>]*>/g, (tag, spec) => {
    let nextTag = tag;
    for (const pair of spec.split(";")) {
      const trimmed = pair.trim();
      if (!trimmed) continue;
      const [attr, key] = trimmed.split(":").map((x) => x.trim());
      if (!attr || !key) continue;
      if (!(key in d)) throw new Error(`[build-i18n] Missing attr key "${key}" in ${lang}`);
      const attrRe = new RegExp(`(\\s${escapeRegex(attr)}=")[^"]*(")`);
      if (!attrRe.test(nextTag)) {
        throw new Error(`[build-i18n] Attribute "${attr}" not found in tag for "${key}"`);
      }
      nextTag = nextTag.replace(attrRe, `$1${escAttr(d[key])}$2`);
      attrCount++;
    }
    return nextTag;
  });

  // 5. Replace JSON-LD block
  const jsonLd = buildJsonLd(lang);
  out = out.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">\n${jsonLd}\n  </script>`
  );

  // 6. Write xx/index.html
  const dir = path.join(ROOT, lang);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), out, "utf8");
  console.log(`${lang}: ${textCount} textos, ${attrCount} atributos`);
}
