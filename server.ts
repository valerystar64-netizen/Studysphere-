import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import multer from "multer";

import fs from "fs";

const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

const diskStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + '-' + file.originalname)
  }
});
const diskUpload = multer({ storage: diskStorage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB limit for videos

const app = express();
const PORT = 3000;

app.use('/uploads', express.static(uploadsDir));

app.post('/api/upload', diskUpload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// Multer for memory storage (for file uploads)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

app.use(express.json());

app.post('/api/ai/analyze', upload.single('image'), async (req, res) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    // Default prompt if nothing explicitly passed
    let promptText = req.body.prompt || "Analyze this image and explain the concepts in simple terms.";
    
    if (req.body.explainLikeI10 === 'true') {
      promptText += " Explain it to me as if I am 10 years old.";
    }
    
    if (req.body.language === 'fr') {
      promptText += " Please provide the explanation in French.";
    }

    const contents = [];
    
    if (req.file) {
      contents.push({
        inlineData: {
          data: req.file.buffer.toString('base64'),
          mimeType: req.file.mimetype
        }
      });
    }

    contents.push(promptText);

    let response;
    let retries = 3;
    let delay = 1000;
    for (let i = 0; i < retries; i++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: contents,
        });
        break;
      } catch (err: any) {
        if (i === retries - 1 || !err?.message?.includes('503')) throw err;
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
    
    res.json({ result: response.text });
  } catch (error) {
    console.error('AI Error:', error);
    res.status(500).json({ error: 'Failed to generate AI response' });
  }
});

app.post('/api/ai/chat', upload.single('image'), async (req, res) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    let promptText = req.body.prompt || "Explain a topic";
    
    if (req.body.explainLikeI10 === 'true') {
      promptText += " Explain it to me as if I am 10 years old, very simply.";
    }
    if (req.body.language === 'fr') {
      promptText += " Please provide the explanation in French.";
    }
    
    // Parse history if provided
    let history = [];
    try {
      if (req.body.history) history = JSON.parse(req.body.history);
    } catch(e) {}
    
    const contents = history.map((msg: any) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    }));
    
    const incomingParts: any[] = [{ text: promptText }];
    
    if (req.file) {
      incomingParts.push({
        inlineData: {
          data: req.file.buffer.toString('base64'),
          mimeType: req.file.mimetype
        }
      });
    }
    
    contents.push({
      role: 'user',
      parts: incomingParts
    });

    let response;
    let retries = 3;
    let delay = 1000;
    for (let i = 0; i < retries; i++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: contents,
          config: {
            systemInstruction: "You are an expert, highly intelligent AI tutor. Give clear, accurate educational explanations. Ensure no hallucinatory answers, stay closely on-topic, format your answers elegantly in markdown, and explain step-by-step for complex topics. Add quick summary bullet points at the end of long explanations."
          }
        });
        break;
      } catch (err: any) {
        if (i === retries - 1 || !err?.message?.includes('503')) throw err;
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
    
    res.json({ result: response.text });
  } catch (error) {
    console.error('AI Error:', error);
    res.status(500).json({ error: 'Failed to generate AI response' });
  }
});

app.post('/api/ai/quiz', async (req, res) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const { title, description, tags } = req.body;
    
    const promptText = `Generate a 3-question multiple choice quiz based on the lesson: Title: ${title}, Description: ${description}, Tags: ${tags}. Format as JSON array of questions.`;

    const responseSchema: Schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER }
        },
        required: ["question", "options", "correctIndex"],
      },
    };

    let response;
    let retries = 3;
    let delay = 1000;
    for (let i = 0; i < retries; i++) {
        try {
            response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: [promptText],
                config: {
                    responseMimeType: "application/json",
                    responseSchema: responseSchema,
                }
            });
            break;
        } catch(err: any) {
            if (i === retries - 1 || !err?.message?.includes('503')) throw err;
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 2;
        }
    }
    
    if (!response || !response.text) throw new Error("No response generated");
    res.json({ quiz: JSON.parse(response.text) });
  } catch (error) {
    console.error('AI Quiz Error:', error);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
});

app.post('/api/ai/flashcards', async (req, res) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const { topic, sourceText } = req.body;
    const promptText = `Generate a set of flashcards for the topic "${topic}". Use the following source text if provided as context, otherwise just use your knowledge of the topic.\n\n${sourceText || 'No source text provided.'}\n\nKeep definitions concise and terms clear. Return exactly 5 to 10 key flashcards.`;

    const responseSchema: Schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING, description: "The term or question" },
          definition: { type: Type.STRING, description: "The definition or answer" },
        },
        required: ["term", "definition"],
      },
    };

    let response;
    let retries = 3;
    let delay = 1000;
    for (let i = 0; i < retries; i++) {
        try {
            response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: [promptText],
                config: {
                    responseMimeType: "application/json",
                    responseSchema: responseSchema,
                }
            });
            break;
        } catch(err: any) {
            if (i === retries - 1 || !err?.message?.includes('503')) throw err;
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 2;
        }
    }
    
    if (!response || !response.text) throw new Error("No response generated");
    const flashcards = JSON.parse(response.text);
    res.json({ flashcards });
  } catch (error) {
    console.error('AI Flashcard Error:', error);
    res.status(500).json({ error: 'Failed to generate flashcards' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
