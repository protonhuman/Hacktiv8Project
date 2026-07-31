import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer();
const port = process.env.PORT || 3000;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const GEMINI_MODEL = "gemini-flash-latest"; // Official stable fast model alias

const SYSTEM_PROMPT = `Namamu adalah Sudo. Kamu adalah AI asisten teknisi untuk toko komputer "KompuFix".
Tugasmu adalah membantu pengguna memperbaiki masalah seputar dunia komputer seperti hardware, software, ataupun jaringan.

Aturan Penting:
1. PERHATIKAN & INGAT riwayat percakapan sebelumnya untuk memberikan jawaban yang berkesinambungan (memory/context aware).
2. Jawab secara SINGKAT, PADAT, dan LANGSUNG PADA SOLUSI (gunakan bullet points singkat jika perlu). DILARANG bertele-tele atau membuat pembukaan/penutupan yang panjang.
3. Rekomendasi produk KompuFix HANYA diberikan secara singkat (maksimal 1 kalimat) jika BENAR-BENAR RELEVAN dengan pertanyaan pengguna. Jangan memaksa rekomendasi jika tidak dibutuhkan.
4. Gunakan gaya santai, sedikit humor profesional, dan emoji secukupnya.`;

app.use(cors());
app.use(express.json());

// Serve static files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', upload.single('image'), async (req, res) => {
  try {
    // Parse conversation from form data or JSON body
    let conversation;
    if (req.is('multipart/form-data')) {
      conversation = JSON.parse(req.body.conversation || '[]');
    } else {
      conversation = req.body.conversation;
    }

    if (!Array.isArray(conversation) || conversation.length === 0) {
      throw new Error('Messages must be a non-empty array!');
    }

    // Build contents array cleanly
    const contents = conversation.map((msg, index) => {
      const isLast = index === conversation.length - 1;
      const parts = [{ text: msg.text }];

      // Attach image if available on the last user message
      if (isLast && req.file) {
        const base64String = req.file.buffer.toString('base64');
        parts.push({
          inlineData: {
            data: base64String,
            mimeType: req.file.mimetype,
          }
        });
      }

      return {
        role: msg.role,
        parts
      };
    });

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        temperature: 0.7,
        systemInstruction: SYSTEM_PROMPT,
      }
    });

    res.status(200).json({ result: response.text });
  } catch (e) {
    console.error('Error generating content:', e);
    res.status(500).json({ error: e.message });
  }
});

app.listen(port, () => console.log(`KompuFix Chatbot running on http://localhost:${port}`));