#!/usr/bin/env node
/**
 * Audits translation files across openimis-fe-*_js and local modules (prl, params)
 * by comparing en.json keys against pt.json and fr.json.
 *
 * Usage: node scripts/i18n-audit.js [workspaceRoot]
 */
const fs = require("fs");
const path = require("path");

const rootDir = process.argv[2] || path.resolve(__dirname, "../..");

function flattenKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj || {})) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

function auditDir(label, translationsDir) {
  const enPath = path.join(translationsDir, "en.json");
  if (!fs.existsSync(enPath)) return;

  const enKeys = new Set(flattenKeys(JSON.parse(fs.readFileSync(enPath, "utf8"))));
  for (const lang of ["pt", "fr"]) {
    const langPath = path.join(translationsDir, `${lang}.json`);
    if (!fs.existsSync(langPath)) {
      console.log(`[${label}] ${lang}.json: MISSING FILE (${enKeys.size} keys missing)`);
      continue;
    }
    const langKeys = new Set(flattenKeys(JSON.parse(fs.readFileSync(langPath, "utf8"))));
    const missing = [...enKeys].filter((k) => !langKeys.has(k));
    if (missing.length > 0) {
      console.log(`[${label}] ${lang}.json: ${missing.length} missing keys`);
    } else {
      console.log(`[${label}] ${lang}.json: OK (0 missing)`);
    }
  }
}

const entries = fs.readdirSync(rootDir, { withFileTypes: true });
for (const entry of entries) {
  if (entry.isDirectory() && entry.name.startsWith("openimis-fe-")) {
    const tDir = path.join(rootDir, entry.name, "src", "translations");
    auditDir(entry.name, tDir);
  }
}

auditDir("openimis-fe_js/prl", path.join(rootDir, "openimis-fe_js", "src", "prl", "translations"));
auditDir("openimis-fe_js/params", path.join(rootDir, "openimis-fe_js", "src", "params", "translations"));
