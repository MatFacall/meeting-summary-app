import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = process.env.PORT || 3001;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5:3b';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    configured: true,
    provider: 'ollama',
    model: OLLAMA_MODEL
  });
});

app.post('/api/summarize', async (req, res) => {
  const transcript = typeof req.body?.transcript === 'string'
    ? req.body.transcript.trim()
    : '';

  if (!transcript) {
    return res.status(400).json({
      error: 'Введите текст встречи, чтобы получить результат.'
    });
  }

  try {
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(120000),
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: 'json',
        options: {
          temperature: 0.2,
          num_predict: 600
        },
        messages: [
          {
            role: 'system',
            content: `Ты помощник, который составляет точные итоги деловых встреч.
Всегда отвечай на русском языке.
Верни только JSON следующей структуры:
{
  "summary": "Краткое резюме на русском языке (2-5 предложений)",
  "tasks": [
    {
      "task": "Что нужно сделать",
      "assignee": "Имя или null",
      "deadline": "Срок или null"
    }
  ]
}

Правила:
- Используй только факты из расшифровки. Ничего не выдумывай.
- В задачи включай только конкретные действия, о которых договорились.
- Ответственного и срок указывай только если они прямо названы.
- Не превращай дату общего события, например релиза, в срок отдельной задачи.
- Если задач не обсуждали, верни пустой массив tasks.
- Если ответственный или срок неизвестен, используй null.
- Пиши кратко и понятно.`
          },
          {
            role: 'user',
            content: transcript
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama вернула ошибку: ${response.status}`);
    }

    const data = await response.json();
    const raw = data.message?.content;

    if (!raw) {
      throw new Error('Модель вернула пустой ответ.');
    }

    const result = JSON.parse(raw);

    if (
      typeof result.summary !== 'string' ||
      !Array.isArray(result.tasks)
    ) {
      throw new Error('Модель вернула ответ в неожиданном формате.');
    }

    const tasks = result.tasks
      .map((item) => ({
        task: typeof item.task === 'string'
          ? item.task.trim()
          : '',
        assignee: typeof item.assignee === 'string'
          ? item.assignee.trim() || null
          : null,
        deadline: typeof item.deadline === 'string'
          ? item.deadline.trim() || null
          : null
      }))
      .filter((item) => item.task);

    return res.json({
      summary: result.summary.trim(),
      tasks
    });

  } catch (error) {
    console.error('Summarization error:', error);

    const isTimeout = error.name === 'TimeoutError';

    return res.status(502).json({
      error: isTimeout
        ? 'Модель отвечает слишком долго. Попробуйте ещё раз.'
        : 'Не удалось обработать встречу. Проверьте, запущена ли Ollama, и попробуйте ещё раз.'
    });
  }
});

// Раздача собранного интерфейса
const distPath = path.resolve(__dirname, '../dist');

app.use(express.static(distPath));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
  console.log(`AI provider: Ollama (${OLLAMA_MODEL})`);
});