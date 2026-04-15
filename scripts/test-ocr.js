const tesseract = require("node-tesseract-ocr");

const config = {
    lang: "eng",
    oem: 1,
    psm: 3,
};

async function testOCR() {
    console.log("Testing OCR functionality...");
    // Ideally user provides an image path as arg
    console.log("No image provided. Please implement full OCR testing logic using node-tesseract-ocr.");
}

testOCR();
