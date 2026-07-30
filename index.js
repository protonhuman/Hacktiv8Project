import {GoogleGenAI} from '@google/genai';
import 'dotenv/config';
import express from 'express';
import multer from 'multer';

const app = express();
const upload = multer();
const port = 3000;

const apiKey = process.env.GEMINI_API_KEY;
const model = 'gemini-3.5-flash-lite';
// console.log(apiKey);

const ai = new GoogleGenAI({
  apiKey,
});

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello Hacktiv8!');
});

app.post('/generate', upload.single('base64file'), async (req, res) => {
  try {
    console.log("Request received!");
    console.log("Body:", req.body);
    console.log("File:", req.file ? req.file.originalname : "No file");
    const {prompt} = req.body;
    let contents = [];

    // Menambahkan prompt teks jika ada, atau gunakan default
    if (prompt) {
      contents.push(prompt);
    } else {
      contents.push("Jelaskan tentang file ini");
    }

    // Jika ada file yang diunggah, konversi ke base64 dan tambahkan ke contents
    if (req.file) {
      const base64String = req.file.buffer.toString("base64");
      contents.push({
        inlineData: {
          data: base64String,
          mimeType: req.file.mimetype
        }
      });
    }

    const response = await ai.models.generateContent({
      model,
      contents,
    });

    res.status(200).json({
      result: response.text,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: error.message || 'Something went wrong',
    });
  }
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});