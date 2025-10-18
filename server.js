import express from "express";
import multer from "multer";
import cors from "cors";
import Tesseract from "tesseract.js";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import fs from "fs";
import OpenAI from "openai";

const app = express();
app.use(cors());
const upload = multer({ dest: "uploads/" });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post("/api/check", upload.fields([{ name: "quote" }, { name: "prices" }]), async (req, res) => {
  try {
    const quote = req.files["quote"][0];
    let text = "";
    if (quote.mimetype === "application/pdf") {
      const data = await pdf(fs.readFileSync(quote.path));
      text = data.text;
    } else if (quote.mimetype.startsWith("image/")) {
      const result = await Tesseract.recognize(quote.path, "pol");
      text = result.data.text;
    } else {
      text = fs.readFileSync(quote.path, "utf8");
    }
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: text }]
    });
    const items = JSON.parse(completion.choices[0].message.content);
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log("✅ CostChecker backend działa na porcie 3000"));
