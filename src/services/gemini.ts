import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface FruitDetection {
  id?: string;
  fruit: string;
  status: 'Ripe' | 'Unripe' | 'Overripe' | 'Damaged' | 'Firm ripe' | 'Soft ripe' | 'Slightly unripe' | 'Bruised' | 'Manual';
  confidence: number;
  explanation: string;
  box_2d?: [number, number, number, number]; // [ymin, xmin, ymax, xmax]
  mask_2d?: [number, number][]; // [y, x] points for segmentation mask
  isManual?: boolean;
}

export async function detectFruitRipeness(base64Image: string, detectedFruits: string[] = []): Promise<FruitDetection[]> {
  const model = "gemini-3.1-pro-preview"; 

  // Early check for API key
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("AUTH_ERROR: Gemini API key is missing or not configured. Please set GEMINI_API_KEY in your environment.");
  }

  const fruitList = detectedFruits.length > 0 
    ? detectedFruits.join(', ') 
    : 'strawberry, mango, orange, melon, apple, banana, grapes, avocado, pineapple, peach, pear, lemon, lime, kiwi, watermelon, blueberry, raspberry, blackberry, cherry, papaya, dragonfruit, passionfruit, lychee, durian';

  const prompt = `
    Analyze this image for fruit ripeness. 
    Detect the following fruits: ${fruitList}.
    For each detected fruit, provide:
    1. The name of the fruit.
    2. Ripeness status: Ripe, Unripe, Overripe, Damaged, Firm ripe, Soft ripe, Slightly unripe, or Bruised.
    3. A confidence score (0-1).
    4. A brief explanation of why it was classified this way (e.g., color, texture, spots).
    5. Bounding box coordinates in the format [ymin, xmin, ymax, xmax] normalized to 1000.
    6. A segmentation mask as a list of [y, x] coordinates (polygon) that tightly fits the fruit's shape, normalized to 1000. Provide at least 8-12 points for a smooth shape.

    Return the result as a JSON array of objects.
  `;

  try {
    // Create a controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: model,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(",")[1] || base64Image,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              fruit: { type: Type.STRING },
              status: { type: Type.STRING, enum: ["Ripe", "Unripe", "Overripe", "Damaged", "Firm ripe", "Soft ripe", "Slightly unripe", "Bruised"] },
              confidence: { type: Type.NUMBER },
              explanation: { type: Type.STRING },
              box_2d: {
                type: Type.ARRAY,
                items: { type: Type.NUMBER },
                description: "[ymin, xmin, ymax, xmax] normalized to 1000",
              },
              mask_2d: {
                type: Type.ARRAY,
                items: {
                  type: Type.ARRAY,
                  items: { type: Type.NUMBER },
                  description: "[y, x] coordinate",
                },
                description: "List of [y, x] points for segmentation mask",
              },
            },
            required: ["fruit", "status", "confidence", "explanation"],
          },
        },
      },
    });

    clearTimeout(timeoutId);

    const text = response.text;
    if (!text) {
      throw new Error("EMPTY_RESPONSE: The AI model returned an empty response. This can happen if the image is too blurry or doesn't contain recognizable fruit.");
    }
    
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        throw new Error("INVALID_FORMAT: Expected an array of detections but received something else.");
      }
      return parsed as FruitDetection[];
    } catch (parseError: unknown) {
      const error = parseError as Error;
      throw new Error(`PARSE_ERROR: Failed to interpret AI results. ${error.message}`);
    }
  } catch (error: unknown) {
    const err = error as Error;
    if (err.name === 'AbortError') {
      throw new Error("TIMEOUT_ERROR: The analysis took too long (over 30 seconds). Please try again with a smaller or clearer image.");
    }
    
    // Categorize errors for the UI
    const msg = err.message || "";
    
    if (msg.includes("fetch") || msg.includes("Network") || msg.includes("Failed to fetch")) {
      throw new Error("NETWORK_ERROR: Connection failed. Suggestion: Please check your internet connection and try again.");
    }
    if (msg.includes("model") || msg.includes("503") || msg.includes("overloaded")) {
      throw new Error("MODEL_ERROR: The AI service is currently overloaded or unavailable. Suggestion: Please wait a few moments and try scanning again.");
    }
    if (msg.includes("API key") || msg.includes("401") || msg.includes("403")) {
      throw new Error("AUTH_ERROR: Authentication failed. Suggestion: The API key might be invalid or expired. Please check your environment variables.");
    }
    if (msg.includes("quota") || msg.includes("429") || msg.includes("rate limit")) {
      throw new Error("QUOTA_ERROR: Rate limit reached. Suggestion: Please wait about 60 seconds before scanning another image.");
    }
    if (msg.includes("safety") || msg.includes("blocked")) {
      throw new Error("SAFETY_ERROR: Content flagged. Suggestion: The image was blocked by safety filters. Try a clearer photo of just the fruit.");
    }
    if (msg.includes("image") || msg.includes("invalid") || msg.includes("400")) {
      throw new Error("IMAGE_ERROR: The AI couldn't process this image. Suggestion: The image might be too large, corrupted, or in an unsupported format. Try a smaller JPEG or PNG.");
    }
    
    throw new Error(msg || "UNKNOWN_ERROR: An unexpected error occurred. Suggestion: Please try again or refresh the page.");
  }
}

export async function generateBatchSummary(results: FruitDetection[], lang: 'en' | 'th' = 'en'): Promise<string> {
  const model = "gemini-3-flash-preview";
  
  const summaryData = results.map(r => ({
    fruit: r.fruit,
    status: r.status,
    confidence: r.confidence
  }));

  const prompt = `
    Based on the following fruit detection results from a batch analysis, provide a concise, insightful summary (2-3 sentences) about the overall quality of the batch. 
    Mention any concerns if there are overripe or damaged fruits, and give a general recommendation for storage or sale.
    The summary should be in ${lang === 'en' ? 'English' : 'Thai'}.
    
    Data: ${JSON.stringify(summaryData)}
    
    Return only the summary text.
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    return response.text || "No summary available.";
  } catch (error) {
    return lang === 'en' ? "Failed to generate AI summary." : "ไม่สามารถสร้างสรุป AI ได้";
  }
}
