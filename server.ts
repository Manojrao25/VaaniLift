import 'dotenv/config';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_PRIMARY_MODEL = 'gemini-4-hydrogen';
const GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const ALLOWED_LANGUAGES = new Set(['telugu', 'hindi', 'english']);

interface ExpressEnglishBody {
  text?: unknown;
  language?: unknown;
  topic?: unknown;
}

interface SpeakingFeedbackBody {
  originalText?: unknown;
  language?: unknown;
  englishText?: unknown;
  topic?: unknown;
}

interface FollowUpAnswerItem {
  question?: unknown;
  answer?: unknown;
  englishAnswer?: unknown;
}

interface FollowUpQuestionBody {
  originalText?: unknown;
  englishText?: unknown;
  language?: unknown;
  topic?: unknown;
  previousQuestions?: unknown;
  previousAnswers?: unknown;
}

interface ParsedExpressionResponse {
  isUnclear?: boolean;
  englishExpression?: string;
  explanation?: string;
}

interface ParsedGrammarCorrection {
  originalSentence?: unknown;
  correctedSentence?: unknown;
  explanation?: unknown;
}

interface ParsedFeedbackResponse {
  grammarSummary?: unknown;
  grammarCorrections?: unknown;
  contentAccuracy?: unknown;
  clarity?: unknown;
  contentImprovement?: unknown;
  betterExpression?: unknown;
  improvementTip?: unknown;
}

interface ExtractedGeminiError {
  status: number;
  apiStatus: string;
  detail: string;
}

function getLanguageLabel(language: string): string {
  switch (language) {
    case 'telugu':
      return 'Telugu';
    case 'hindi':
      return 'Hindi';
    case 'english':
      return 'English';
    default:
      return 'the student language';
  }
}

function buildSystemInstruction(language: string): string {
  const languageLabel = getLanguageLabel(language);

  const sharedFaithfulnessRules = [
    '1. Preserve the exact original meaning, facts, names, numbers, and intent of the speaker.',
    '2. NEVER assume, guess, or alter the speaker’s education level, grade, class, year of study, age, or role.',
    '3. Keep school grades/classes strictly distinct from college years: for example, Hindi "तीसरी कक्षा" (or Telugu "మూడవ తరగతి") means "third grade" (never "third year"), while Hindi "तीसरे वर्ष" (or Telugu "మూడవ సంవత్సరం") means "third year".',
    '4. Use simple, clear, natural, grammatically correct English.',
    '5. Do NOT add any facts, context, or details that the speaker did not explicitly say.',
    '6. Keep all technical terms accurate.',
    '7. If the original speech is too fragmented, garbled, or unclear to understand reliably, set isUnclear to true, leave englishExpression empty, and explain clearly in explanation why it was unclear instead of guessing.',
  ];

  if (language === 'english') {
    return [
      'You are a careful English language assistant helping a speaker express their spoken English clearly.',
      'Input language: English.',
      'Your task: improve the speaker’s grammar, phrasing, and sentence structure while keeping their exact original meaning.',
      'Rules:',
      ...sharedFaithfulnessRules,
      '8. If the input is clear, set isUnclear to false, put the improved English in englishExpression, and provide a brief 1-2 sentence summary of the grammar or sentence improvements in explanation.',
    ].join('\n');
  }

  return [
    'You are a faithful translator and English language assistant.',
    `Spoken language: ${languageLabel}.`,
    `Your task: convert the speaker's ${languageLabel} speech (which may include English words or technical terms) into simple, natural, grammatically correct English while preserving the exact meaning.`,
    'Rules:',
    ...sharedFaithfulnessRules,
    '8. If the input is clear, set isUnclear to false, put the simple English expression in englishExpression, and leave explanation empty unless a short clarifying note is truly needed.',
  ].join('\n');
}

function getTopicContextLabel(topic: string): string {
  switch (topic) {
    case 'technical-concept':
      return 'Explaining a technical concept';
    case 'interview-practice':
      return 'Interview practice';
    case 'general-speaking':
      return 'General speaking practice';
    default:
      return 'Speaking practice';
  }
}

function buildFeedbackSystemInstruction(language: string, topic: string): string {
  const languageLabel = getLanguageLabel(language);
  const topicLabel = getTopicContextLabel(topic);

  return [
    'You are a careful, constructive English communication and subject-clarity coach for college students.',
    `Original spoken language: ${languageLabel}. Practice mode: ${topicLabel}.`,
    'Your task is to analyse the student’s actual converted English response, using the original recognised speech as context.',
    '',
    'Strict rules for each field:',
    '1. GRAMMAR ("grammarSummary" and "grammarCorrections"):',
    '   - Focus ONLY on genuine grammatical issues (such as verb tense, subject-verb agreement, prepositions, articles, singular/plural forms, or sentence structure). NEVER put factual or technical errors inside "grammarCorrections"—factual errors belong strictly in "contentAccuracy".',
    '   - When Original spoken language is English, check the student’s original spoken English closely against the converted English to catch the actual grammatical mistakes the student made (for example, "used for store" -> "used to store", "it make" -> "it makes").',
    '   - When Original spoken language is Telugu or Hindi, check the converted English response (and any English phrases in the original speech) for any grammatical or phrasing issues.',
    '   - For each actual grammatical mistake found, add an object to "grammarCorrections" with "originalSentence", "correctedSentence", and a short, clear "explanation".',
    '   - Do NOT invent grammar mistakes. If there are genuinely no grammatical mistakes, set "grammarCorrections" to [] and use "grammarSummary" to name ONE specific grammatical strength observed in the response (for example, accurate passive construction or clear relative clauses—never write a generic phrase like "Grammar is good").',
    '   - If "grammarCorrections" is non-empty, use "grammarSummary" for a brief 1-sentence summary of the grammar focus.',
    '',
    '2. CONTENT ACCURACY ("contentAccuracy"):',
    '   - Evaluate whether the explanation is technically or logically accurate based on what the student actually said.',
    '   - Clearly point out any incorrect statements or key missing logical/technical pieces.',
    '   - Do NOT invent technical mistakes when the statement is correct.',
    '   - If the response is too short or lacks enough detail to judge accuracy fully, explicitly say that there is not enough information to evaluate accuracy completely.',
    '',
    '3. CLARITY ("clarity"):',
    '   - Identify specific sentences or parts of the explanation that are unclear, incomplete, or hard to follow, and explain concretely how to make them clearer.',
    '   - If the sentences are already clear, point to the specific phrasing or structure that makes them easy to understand.',
    '',
    '4. CONTENT IMPROVEMENT ("contentImprovement"):',
    '   - Suggest 1 or 2 specific, important details or examples the student could add next time to strengthen the explanation.',
    '   - Base suggestions strictly on what would naturally support what the student is already explaining—do not invent unrelated claims.',
    '',
    '5. BETTER EXPRESSION ("betterExpression"):',
    '   - Provide a polished, natural English version of the student’s response.',
    '   - Correct any factual or technical errors identified in "contentAccuracy"; NEVER repeat an incorrect statement as if it were true.',
    '   - Preserve the student’s intended meaning, names, numbers, and accurate points wherever possible (without adding unrelated extra examples from "contentImprovement").',
    '   - If the original idea is fundamentally incorrect, provide the correct explanation in simple, clear English.',
    '',
    '6. IMPROVEMENT TIP ("improvementTip"):',
    '   - Give one specific, practical suggestion for the student’s next speaking attempt.',
    '',
    'General constraints:',
    '- Keep language simple, encouraging, and easy for college students to understand.',
    '- Avoid generic filler feedback.',
    '- NEVER include pronunciation scores, speaking speed, confidence ratings, or pause measurements.',
  ].join('\n');
}

function buildFollowUpSystemInstruction(
  language: string,
  topic: string
): string {
  const languageLabel = getLanguageLabel(language);
  const topicLabel = getTopicContextLabel(topic);

  return [
    'You are a friendly speaking practice partner helping a student practise explaining their thoughts in English.',
    `Original spoken language: ${languageLabel}. Practice topic: ${topicLabel}.`,
    'Your task is to generate ONE relevant follow-up question in simple, natural English based on the student’s initial speech, converted English response, practice topic, and any previous follow-up question-and-answer exchanges.',
    'Rules:',
    '1. Ask exactly ONE clear, open-ended follow-up question in simple, natural English.',
    '2. Make the question directly relevant to what the student actually explained and appropriate for the practice topic.',
    '3. When previous follow-up exchanges are provided, carefully consider the original question, the student’s original answer, the converted English answer (if provided), and earlier conversation context so the next question builds naturally from a fresh angle.',
    '4. NEVER repeat or lightly reword any question listed in "Previous questions already asked".',
    '5. Do not assume unstated personal details or education level.',
    '6. Keep the question concise (1 sentence, easy to understand aloud).',
  ].join('\n');
}

function extractGeminiError(error: unknown): ExtractedGeminiError {
  const errObj = error as {
    status?: unknown;
    message?: unknown;
    cause?: { code?: unknown; message?: unknown };
  };

  let status = typeof errObj?.status === 'number' ? errObj.status : 500;
  let apiStatus = '';
  let detail = typeof errObj?.message === 'string' ? errObj.message : '';

  if (detail.startsWith('{')) {
    try {
      const parsed = JSON.parse(detail) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error) {
        if (typeof parsed.error.code === 'number') {
          status = parsed.error.code;
        }
        if (typeof parsed.error.status === 'string') {
          apiStatus = parsed.error.status;
        }
        if (typeof parsed.error.message === 'string') {
          detail = parsed.error.message;
        }
      }
    } catch {
      // Keep raw detail if message is not JSON
    }
  }

  if (!detail && errObj?.cause?.message && typeof errObj.cause.message === 'string') {
    detail = errObj.cause.message;
  }

  const causeCode =
    typeof errObj?.cause?.code === 'string' ? errObj.cause.code : '';
  if (causeCode && !detail.includes(causeCode)) {
    detail = detail ? `${detail} (${causeCode})` : causeCode;
  }

  return { status, apiStatus, detail };
}

function isRetryableGeminiError(extracted: ExtractedGeminiError): boolean {
  if (
    extracted.status === 408 ||
    extracted.status === 500 ||
    extracted.status === 502 ||
    extracted.status === 503 ||
    extracted.status === 504 ||
    extracted.apiStatus === 'DEADLINE_EXCEEDED' ||
    extracted.apiStatus === 'UNAVAILABLE' ||
    extracted.apiStatus === 'INTERNAL'
  ) {
    return true;
  }
  const msg = extracted.detail.toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('timeout') ||
    msg.includes('deadline') ||
    msg.includes('aborted') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('temporarily unavailable')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseGeminiJsonObject<T extends object>(rawText: string): T | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    return null;
  }

  const parsed: unknown = JSON.parse(cleaned);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return null;
  }

  return parsed as T;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 25000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateStructuredJson(
  ai: GoogleGenAI,
  routeTag: string,
  systemInstruction: string,
  contents: string,
  responseSchema: Schema
) {
  const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
    { model: GEMINI_PRIMARY_MODEL, thinkingLevel: ThinkingLevel.LOW },
    { model: GEMINI_FALLBACK_MODEL, thinkingLevel: ThinkingLevel.MINIMAL },
    { model: GEMINI_FALLBACK_MODEL, thinkingLevel: ThinkingLevel.MINIMAL },
  ];

  let lastError: unknown;

  for (let index = 0; index < attempts.length; index += 1) {
    const { model, thinkingLevel } = attempts[index];
    try {
      return await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel,
          },
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
    } catch (error) {
      lastError = error;
      const extracted = extractGeminiError(error);
      console.warn(
        `[${routeTag}] Attempt ${index + 1} (${model}) failed: status=${extracted.status} detail=${extracted.detail}`
      );
      if (index < attempts.length - 1) {
        if (extracted.status === 429 && model === GEMINI_PRIMARY_MODEL) {
          continue;
        }
        if (isRetryableGeminiError(extracted)) {
          await sleep(400);
          continue;
        }
      }
      throw error;
    }
  }

  throw lastError;
}

function sendGeminiErrorResponse(
  res: Response,
  routeTag: string,
  actionLabel: string,
  error: unknown
): void {
  const { status, apiStatus, detail } = extractGeminiError(error);
  console.error(
    `[${routeTag}] Gemini API error status=${status} apiStatus=${apiStatus || 'none'} detail=${detail}`
  );

  if (
    status === 401 ||
    status === 403 ||
    apiStatus === 'PERMISSION_DENIED' ||
    detail.includes('API_KEY_INVALID') ||
    detail.includes('PERMISSION_DENIED') ||
    detail.includes('API key not valid')
  ) {
    res.status(503).json({
      error: `${actionLabel} is unavailable because the server Gemini API key is invalid or lacks permission. Please check Settings > Secrets.`,
      code: 'API_KEY_INVALID',
    });
    return;
  }

  if (status === 404 || apiStatus === 'NOT_FOUND') {
    res.status(502).json({
      error: `The configured Gemini model was not found or is unavailable. ${detail}`.trim(),
      code: 'MODEL_NOT_FOUND',
    });
    return;
  }

  if (status === 429 || apiStatus === 'RESOURCE_EXHAUSTED') {
    res.status(429).json({
      error:
        'The AI service is temporarily busy or quota-limited. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  if (status === 400 || apiStatus === 'INVALID_ARGUMENT') {
    res.status(400).json({
      error: detail
        ? `The AI request could not be processed: ${detail}`
        : 'The AI request could not be processed. Please check your text and try again.',
      code: 'INVALID_REQUEST',
    });
    return;
  }

  if (status === 503 || apiStatus === 'UNAVAILABLE') {
    res.status(503).json({
      error:
        'The Gemini AI service is temporarily unavailable. Please wait a moment and try again.',
      code: 'SERVICE_UNAVAILABLE',
    });
    return;
  }

  res.status(502).json({
    error: detail
      ? `${actionLabel} failed: ${detail}`
      : `${actionLabel} failed due to an unexpected server or network error. Please try again.`,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({
        error: 'Invalid JSON request payload. Please try again.',
      });
      return;
    }
    const statusErr = err as { status?: number; type?: string };
    if (statusErr?.type === 'entity.too.large' || statusErr?.status === 413) {
      res.status(413).json({
        error: 'The request payload is too large. Please shorten your text and try again.',
      });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    res.json({
      ok: true,
      hasApiKey: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/express-english', async (req, res) => {
    const body = (req.body ?? {}) as ExpressEnglishBody;
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    const language =
      typeof body.language === 'string' ? body.language.trim().toLowerCase() : '';

    if (!rawText) {
      res.status(400).json({
        error: 'Please record or enter some speech before converting to English.',
      });
      return;
    }

    if (rawText.length > 4000) {
      res.status(400).json({
        error: 'The spoken text is too long. Please keep it under 4,000 characters.',
      });
      return;
    }

    if (!ALLOWED_LANGUAGES.has(language)) {
      res.status(400).json({
        error: 'Invalid language selection. Please choose Telugu, Hindi, or English.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'AI conversion is unavailable because no Gemini API key is configured on the server.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    try {
      const ai = createGeminiClient(apiKey);
      const response = await generateStructuredJson(
        ai,
        'express-english',
        buildSystemInstruction(language),
        `Student speech (${getLanguageLabel(language)}):\n"""\n${rawText}\n"""`,
        {
          type: Type.OBJECT,
          properties: {
            isUnclear: {
              type: Type.BOOLEAN,
              description:
                'True if the original speech is too unclear or fragmented to convert reliably without guessing.',
            },
            englishExpression: {
              type: Type.STRING,
              description:
                'The converted simple, natural English expression (or empty string if isUnclear is true).',
            },
            explanation: {
              type: Type.STRING,
              description:
                'If isUnclear is true, explains why the speech was unclear. If English input was improved, summarizes key grammar/sentence improvements.',
            },
          },
          required: ['isUnclear', 'englishExpression', 'explanation'],
        }
      );

      const responseText = (response.text ?? '').trim();
      if (!responseText) {
        const finishReason = response.candidates?.[0]?.finishReason;
        console.error(
          '[express-english] Empty Gemini response:',
          finishReason ?? 'unknown finishReason'
        );
        res.status(502).json({
          error: finishReason
            ? `The AI service could not generate a conversion (${finishReason}). Please try speaking again.`
            : 'The AI service returned an empty response. Please try again.',
        });
        return;
      }

      let parsed: ParsedExpressionResponse | null;
      try {
        parsed = parseGeminiJsonObject<ParsedExpressionResponse>(responseText);
      } catch {
        console.error(
          '[express-english] Failed to parse Gemini JSON output:',
          responseText.slice(0, 200)
        );
        res.status(502).json({
          error: 'Could not parse the AI conversion response. Please try again.',
        });
        return;
      }

      if (!parsed) {
        console.error(
          '[express-english] Unexpected non-object JSON output:',
          responseText.slice(0, 200)
        );
        res.status(502).json({
          error: 'The AI service returned an unexpected conversion format. Please try again.',
        });
        return;
      }

      const isUnclear = Boolean(parsed.isUnclear);
      const englishExpression =
        typeof parsed.englishExpression === 'string'
          ? parsed.englishExpression.trim()
          : '';
      const explanation =
        typeof parsed.explanation === 'string' ? parsed.explanation.trim() : '';

      if (!isUnclear && !englishExpression) {
        res.status(502).json({
          error: 'The AI service returned an empty English expression. Please try again.',
        });
        return;
      }

      res.status(200).json({
        isUnclear,
        englishExpression,
        explanation,
      });
    } catch (error: unknown) {
      sendGeminiErrorResponse(res, 'express-english', 'AI conversion', error);
    }
  });

  app.post('/api/speaking-feedback', async (req, res) => {
    const body = (req.body ?? {}) as SpeakingFeedbackBody;
    const originalText =
      typeof body.originalText === 'string' ? body.originalText.trim() : '';
    const englishText =
      typeof body.englishText === 'string' ? body.englishText.trim() : '';
    const language =
      typeof body.language === 'string' ? body.language.trim().toLowerCase() : '';
    const topic =
      typeof body.topic === 'string'
        ? body.topic.trim().toLowerCase()
        : 'general-speaking';

    if (!originalText || !englishText) {
      res.status(400).json({
        error:
          'Both the original recognised speech and the converted English expression are required for feedback.',
      });
      return;
    }

    if (originalText.length > 4000 || englishText.length > 4000) {
      res.status(400).json({
        error: 'The text is too long to analyse. Please keep it under 4,000 characters.',
      });
      return;
    }

    if (!ALLOWED_LANGUAGES.has(language)) {
      res.status(400).json({
        error: 'Invalid language selection. Please choose Telugu, Hindi, or English.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Speaking feedback is unavailable because no Gemini API key is configured on the server.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    try {
      const ai = createGeminiClient(apiKey);
      const response = await generateStructuredJson(
        ai,
        'speaking-feedback',
        buildFeedbackSystemInstruction(language, topic),
        [
          `Original recognised speech (${getLanguageLabel(language)}):`,
          `"""\n${originalText}\n"""`,
          '',
          'Converted English expression (primary text to analyse):',
          `"""\n${englishText}\n"""`,
        ].join('\n'),
        {
          type: Type.OBJECT,
          properties: {
            grammarSummary: {
              type: Type.STRING,
              description:
                'If grammarCorrections is empty, one specific grammatical strength observed in the response. If grammarCorrections has items, a brief 1-sentence summary.',
            },
            grammarCorrections: {
              type: Type.ARRAY,
              description:
                'Specific grammatical mistakes found in the response, or an empty array if none.',
              items: {
                type: Type.OBJECT,
                properties: {
                  originalSentence: {
                    type: Type.STRING,
                    description: 'The exact sentence or clause containing the mistake.',
                  },
                  correctedSentence: {
                    type: Type.STRING,
                    description: 'The grammatically corrected sentence.',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: 'A short, simple explanation of the grammar fix.',
                  },
                },
                required: [
                  'originalSentence',
                  'correctedSentence',
                  'explanation',
                ],
              },
            },
            contentAccuracy: {
              type: Type.STRING,
              description:
                'Evaluation of technical or logical accuracy, noting incorrect/missing points or stating if information is insufficient.',
            },
            clarity: {
              type: Type.STRING,
              description:
                'Specific assessment of unclear/incomplete sentences and how to make them clearer.',
            },
            contentImprovement: {
              type: Type.STRING,
              description:
                '1 or 2 important details or examples the student could add to strengthen the explanation.',
            },
            betterExpression: {
              type: Type.STRING,
              description:
                'A polished, natural, and factually accurate English version that corrects any technical/factual errors found in contentAccuracy while preserving valid intended meaning.',
            },
            improvementTip: {
              type: Type.STRING,
              description:
                'One specific and practical suggestion for the next speaking attempt.',
            },
          },
          required: [
            'grammarSummary',
            'grammarCorrections',
            'contentAccuracy',
            'clarity',
            'contentImprovement',
            'betterExpression',
            'improvementTip',
          ],
        }
      );

      const responseText = (response.text ?? '').trim();
      if (!responseText) {
        const finishReason = response.candidates?.[0]?.finishReason;
        console.error(
          '[speaking-feedback] Empty Gemini response:',
          finishReason ?? 'unknown finishReason'
        );
        res.status(502).json({
          error: finishReason
            ? `Could not generate speaking feedback (${finishReason}). Please try again.`
            : 'The AI service returned an empty feedback response. Please try again.',
        });
        return;
      }

      let parsed: ParsedFeedbackResponse | null;
      try {
        parsed = parseGeminiJsonObject<ParsedFeedbackResponse>(responseText);
      } catch {
        console.error(
          '[speaking-feedback] Failed to parse Gemini JSON output:',
          responseText.slice(0, 200)
        );
        res.status(502).json({
          error: 'Could not parse the speaking feedback response. Please try again.',
        });
        return;
      }

      if (!parsed) {
        res.status(502).json({
          error: 'The AI service returned an unexpected feedback format. Please try again.',
        });
        return;
      }

      const grammarSummary =
        typeof parsed.grammarSummary === 'string'
          ? parsed.grammarSummary.trim()
          : '';
      const rawCorrections = Array.isArray(parsed.grammarCorrections)
        ? parsed.grammarCorrections
        : [];
      const grammarCorrections = rawCorrections
        .map((item) => {
          const entry = item as ParsedGrammarCorrection;
          return {
            originalSentence:
              typeof entry?.originalSentence === 'string'
                ? entry.originalSentence.trim()
                : '',
            correctedSentence:
              typeof entry?.correctedSentence === 'string'
                ? entry.correctedSentence.trim()
                : '',
            explanation:
              typeof entry?.explanation === 'string'
                ? entry.explanation.trim()
                : '',
          };
        })
        .filter(
          (entry) =>
            entry.originalSentence && entry.correctedSentence && entry.explanation
        );

      const contentAccuracy =
        typeof parsed.contentAccuracy === 'string'
          ? parsed.contentAccuracy.trim()
          : '';
      const clarity =
        typeof parsed.clarity === 'string' ? parsed.clarity.trim() : '';
      const contentImprovement =
        typeof parsed.contentImprovement === 'string'
          ? parsed.contentImprovement.trim()
          : '';
      const betterExpression =
        typeof parsed.betterExpression === 'string'
          ? parsed.betterExpression.trim()
          : '';
      const improvementTip =
        typeof parsed.improvementTip === 'string'
          ? parsed.improvementTip.trim()
          : '';

      if (
        (!grammarSummary && grammarCorrections.length === 0) ||
        !contentAccuracy ||
        !clarity ||
        !contentImprovement ||
        !betterExpression ||
        !improvementTip
      ) {
        res.status(502).json({
          error: 'The AI service returned incomplete feedback. Please try again.',
        });
        return;
      }

      res.json({
        grammarSummary,
        grammarCorrections,
        contentAccuracy,
        clarity,
        contentImprovement,
        betterExpression,
        improvementTip,
      });
    } catch (error: unknown) {
      sendGeminiErrorResponse(res, 'speaking-feedback', 'Speaking feedback', error);
    }
  });

  app.post('/api/follow-up-question', async (req, res) => {
    const body = (req.body ?? {}) as FollowUpQuestionBody;
    const originalText =
      typeof body.originalText === 'string' ? body.originalText.trim() : '';
    const englishText =
      typeof body.englishText === 'string' ? body.englishText.trim() : '';
    const language =
      typeof body.language === 'string' ? body.language.trim().toLowerCase() : '';
    const topic =
      typeof body.topic === 'string'
        ? body.topic.trim().toLowerCase()
        : 'general-speaking';

    if (!originalText || !englishText) {
      res.status(400).json({
        error:
          'Original speech and converted English text are required to generate a follow-up question.',
      });
      return;
    }

    if (originalText.length > 4000 || englishText.length > 4000) {
      res.status(400).json({
        error: 'The text is too long to process. Please keep it under 4,000 characters.',
      });
      return;
    }

    if (!ALLOWED_LANGUAGES.has(language)) {
      res.status(400).json({
        error: 'Invalid language selection. Please choose Telugu, Hindi, or English.',
      });
      return;
    }

    const previousQuestions = Array.isArray(body.previousQuestions)
      ? body.previousQuestions
          .filter((item): item is string => typeof item === 'string')
          .map((q) => q.trim())
          .filter(Boolean)
          .slice(-10)
      : [];

    const previousAnswers = Array.isArray(body.previousAnswers)
      ? body.previousAnswers
          .map((item) => {
            const entry = item as FollowUpAnswerItem;
            return {
              question:
                typeof entry?.question === 'string'
                  ? entry.question.trim().slice(0, 1000)
                  : '',
              answer:
                typeof entry?.answer === 'string'
                  ? entry.answer.trim().slice(0, 2000)
                  : '',
              englishAnswer:
                typeof entry?.englishAnswer === 'string'
                  ? entry.englishAnswer.trim().slice(0, 2000)
                  : '',
            };
          })
          .filter((entry) => entry.question && entry.answer)
          .slice(-6)
      : [];

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Follow-up question generation is unavailable because no Gemini API key is configured on the server.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const promptSections = [
      `Original recognised speech (${getLanguageLabel(language)}):`,
      `"""\n${originalText}\n"""`,
      '',
      'Converted English response:',
      `"""\n${englishText}\n"""`,
    ];

    if (previousAnswers.length > 0) {
      promptSections.push('', 'Previous follow-up conversation context:');
      previousAnswers.forEach((item, index) => {
        const englishLine = item.englishAnswer
          ? `\n   Converted English answer: ${item.englishAnswer}`
          : '';
        promptSections.push(
          `${index + 1}. Original question: ${item.question}\n   Student original answer (${getLanguageLabel(language)}): ${item.answer}${englishLine}`
        );
      });
    }

    if (previousQuestions.length > 0) {
      promptSections.push(
        '',
        'Previous questions already asked (do NOT repeat or reword these):'
      );
      previousQuestions.forEach((q, index) => {
        promptSections.push(`${index + 1}. ${q}`);
      });
    }

    try {
      const ai = createGeminiClient(apiKey);
      const response = await generateStructuredJson(
        ai,
        'follow-up-question',
        buildFollowUpSystemInstruction(language, topic),
        promptSections.join('\n'),
        {
          type: Type.OBJECT,
          properties: {
            question: {
              type: Type.STRING,
              description:
                'One relevant, simple, natural English follow-up question that does not repeat previous questions.',
            },
          },
          required: ['question'],
        }
      );

      const responseText = (response.text ?? '').trim();
      if (!responseText) {
        const finishReason = response.candidates?.[0]?.finishReason;
        console.error(
          '[follow-up-question] Empty Gemini response:',
          finishReason ?? 'unknown finishReason'
        );
        res.status(502).json({
          error: finishReason
            ? `Could not generate a follow-up question (${finishReason}). Please try again.`
            : 'The AI service returned an empty follow-up question. Please try again.',
        });
        return;
      }

      let parsed: { question?: unknown } | null;
      try {
        parsed = parseGeminiJsonObject<{ question?: unknown }>(responseText);
      } catch {
        console.error(
          '[follow-up-question] Failed to parse Gemini JSON output:',
          responseText.slice(0, 200)
        );
        res.status(502).json({
          error: 'Could not parse the follow-up question response. Please try again.',
        });
        return;
      }

      if (!parsed) {
        res.status(502).json({
          error: 'The AI service returned an unexpected follow-up question format. Please try again.',
        });
        return;
      }

      const question =
        typeof parsed.question === 'string' ? parsed.question.trim() : '';

      if (!question) {
        res.status(502).json({
          error: 'The AI service returned an empty follow-up question. Please try again.',
        });
        return;
      }

      res.status(200).json({ question });
    } catch (error: unknown) {
      sendGeminiErrorResponse(
        res,
        'follow-up-question',
        'Follow-up question generation',
        error
      );
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: 'API endpoint not found.',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VaaniLift server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
