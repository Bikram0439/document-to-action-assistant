const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

/**
 * Splits raw text into paragraph-level sections so every extracted item
 * can be traced back to a concrete, human-readable location.
 */
function splitIntoParagraphSections(rawText, pagePrefix = "") {
  const paragraphs = rawText
    .split(/\r?\n\s*\r?\n/) // blank-line separated paragraphs
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  return paragraphs.map((text, idx) => {
    const paraNum = idx + 1;
    const sectionId = `${pagePrefix ? pagePrefix + "-" : ""}p${paraNum}`;
    const label = pagePrefix
      ? `${pagePrefix}, Paragraph ${paraNum}`
      : `Paragraph ${paraNum}`;
    return { sectionId, label, text };
  });
}

async function parseTxtOrMd(filePath) {
  const rawText = fs.readFileSync(filePath, "utf-8");
  const sections = splitIntoParagraphSections(rawText);
  return { rawText, sections };
}

async function parseDocx(filePath) {
  const buffer = fs.readFileSync(filePath);
  const result = await mammoth.extractRawText({ buffer });
  const rawText = result.value;
  const sections = splitIntoParagraphSections(rawText);
  return { rawText, sections };
}

async function parsePdf(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  const rawText = data.text;

  // pdf-parse separates pages with form-feed characters (\f) in most builds;
  // fall back to treating the whole document as one page if that's absent.
  const pages = rawText.includes("\f") ? rawText.split("\f") : [rawText];

  let sections = [];
  pages.forEach((pageText, pageIdx) => {
    const pageSections = splitIntoParagraphSections(pageText, `Page ${pageIdx + 1}`);
    sections = sections.concat(pageSections);
  });

  return { rawText, sections };
}

async function parseDocument(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  let fileType;
  let parsed;

  if (ext === ".pdf") {
    fileType = "pdf";
    parsed = await parsePdf(filePath);
  } else if (ext === ".docx") {
    fileType = "docx";
    parsed = await parseDocx(filePath);
  } else if (ext === ".md") {
    fileType = "md";
    parsed = await parseTxtOrMd(filePath);
  } else if (ext === ".txt") {
    fileType = "txt";
    parsed = await parseTxtOrMd(filePath);
  } else {
    throw new Error(`Unsupported file type: ${ext}. Supported: .pdf, .docx, .txt, .md`);
  }

  if (!parsed.rawText || parsed.rawText.trim().length === 0) {
    throw new Error(`No extractable text found in ${originalName}.`);
  }

  return { fileType, rawText: parsed.rawText, sections: parsed.sections };
}

module.exports = { parseDocument };
