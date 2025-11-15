import { GoogleGenAI, Type } from "@google/genai";
import { PuzzleSolution } from '../types';

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

const puzzleSolverPrompt = (wordsToFind: string) => `
You are an expert word puzzle solver. Your task is to analyze the provided image of a word search puzzle and find a list of words within it.

First, accurately parse the image to create a character grid.

Second, find the locations of the following words in the grid. The words can be oriented horizontally, vertically, or diagonally in any direction.
Words to find:
${wordsToFind}

Your output MUST be a single, valid JSON object that adheres to the provided schema. The JSON object must have two keys: "grid" and "foundWords".
- The "grid" key's value must be a 2D array of uppercase strings, where each inner array represents a row of letters. All rows must have the same number of columns.
- The "foundWords" key's value must be an array of objects. Each object represents a word found in the puzzle and must have three keys: "word", "start", and "end".
  - "word": The word that was found (must be one of the words from the provided list).
  - "start": A two-element array of numbers [rowIndex, colIndex] for the starting letter of the word. The top-left cell of the grid corresponds to coordinate [0, 0].
  - "end": A two-element array of numbers [rowIndex, colIndex] for the ending letter of the word.
  - All coordinates MUST be 0-indexed.

Crucially, after identifying the coordinates, you must perform a self-correction check. For each entry in your "foundWords" array, you must verify that the character at grid[start[0]][start[1]] exactly matches the first letter of the word, and the character at grid[end[0]][end[1]] exactly matches the last letter of the word. Your coordinates must be perfectly accurate.

If a word from the list is not found in the grid, do not include it in the "foundWords" array. Do not invent words or locations. Ensure every letter in the grid is correctly identified.
`;

export const solvePuzzle = async (imageFile: File, words: string, apiKey: string): Promise<PuzzleSolution> => {
  if (!apiKey) {
    throw new Error("API key not found. Please provide an API key.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const imagePart = await fileToGenerativePart(imageFile);
  const textPart = { text: puzzleSolverPrompt(words) };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, textPart] },
    config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                grid: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                    }
                },
                foundWords: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            word: { type: Type.STRING },
                            start: { 
                                type: Type.ARRAY, 
                                items: { type: Type.INTEGER } 
                            },
                            end: {
                                type: Type.ARRAY,
                                items: { type: Type.INTEGER }
                            }
                        }
                    }
                }
            }
        }
    }
  });

  try {
    let jsonString = response.text.trim();
    // The model can sometimes wrap the JSON in ```json ... ```.
    // This cleaning step ensures that we can parse the JSON correctly.
    const jsonMatch = jsonString.match(/```json\n([\s\S]*)\n```/);
    if (jsonMatch) {
      jsonString = jsonMatch[1];
    }
    
    const result = JSON.parse(jsonString);
    return result as PuzzleSolution;
  } catch (e) {
    console.error("Failed to parse Gemini response:", e);
    console.error("Raw response:", response.text);
    throw new Error("The puzzle solution could not be read. The model may have returned an invalid format.");
  }
};