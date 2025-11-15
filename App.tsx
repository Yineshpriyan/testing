import React, { useState, useCallback, useEffect } from 'react';
import { PuzzleSolution } from './types';
import { solvePuzzle } from './services/geminiService';
import PuzzleGrid from './components/PuzzleGrid';
import FoundWordsTable from './components/FoundWordsTable';
import { UploadIcon, LoadingSpinner, WandIcon } from './components/icons';
import ApiKeyModal from './components/ApiKeyModal';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [words, setWords] = useState<string>('');
  const [solution, setSolution] = useState<PuzzleSolution | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedApiKey = sessionStorage.getItem('gemini-api-key');
    if (storedApiKey) {
      setApiKey(storedApiKey);
    }
  }, []);

  const handleApiKeySubmit = (newApiKey: string) => {
    setApiKey(newApiKey);
    sessionStorage.setItem('gemini-api-key', newApiKey);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setSolution(null);
      setError(null);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!imageFile || !words.trim()) {
      setError('Please provide both a puzzle image and a list of words.');
      return;
    }
    if (!apiKey) {
      setError('API Key is missing. Please set your API key to continue.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setSolution(null);

    try {
      const result = await solvePuzzle(imageFile, words, apiKey);
      setSolution(result);
      if (result.foundWords.length === 0) {
        setError("The grid was parsed, but no words from your list were found.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [imageFile, words, apiKey]);

  return (
    <>
      {!apiKey && <ApiKeyModal onApiKeySubmit={handleApiKeySubmit} />}
      <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 sm:p-8">
        <div className="w-full max-w-4xl mx-auto">
          <header className="text-center mb-8">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-blue-500">
              Gemini Word Puzzle Solver
            </h1>
            <p className="mt-2 text-gray-400">Upload a puzzle image, list the words, and let AI do the rest.</p>
          </header>

          <main className="bg-gray-800/50 backdrop-blur-sm p-6 sm:p-8 rounded-2xl shadow-2xl border border-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Image Input */}
              <div className="flex flex-col items-center justify-center bg-gray-900/50 p-6 rounded-lg border-2 border-dashed border-gray-600 hover:border-teal-400 transition-colors">
                <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Puzzle preview" className="max-h-48 rounded-md mb-4 object-contain" />
                  ) : (
                    <>
                      <UploadIcon />
                      <span className="mt-2 text-sm text-gray-400">Select puzzle image</span>
                    </>
                  )}
                </label>
                <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                {imageFile && <span className="text-xs text-gray-500 mt-2 truncate max-w-full">{imageFile.name}</span>}
              </div>

              {/* Words Input */}
              <div className="flex flex-col">
                <label htmlFor="words-input" className="mb-2 font-semibold text-gray-300">Words to Find</label>
                <textarea
                  id="words-input"
                  value={words}
                  onChange={(e) => setWords(e.target.value)}
                  placeholder="Enter words, separated by commas or new lines..."
                  rows={6}
                  className="w-full bg-gray-900/70 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-200 placeholder-gray-500"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <button
                onClick={handleSubmit}
                disabled={isLoading || !imageFile || !words.trim() || !apiKey}
                className="flex items-center justify-center w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-teal-500 to-blue-600 text-white font-bold rounded-lg shadow-lg hover:shadow-xl hover:scale-105 transform transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
              >
                {isLoading ? <><LoadingSpinner /> Processing...</> : <><WandIcon /> Solve Puzzle</>}
              </button>
            </div>

          </main>

          {error && (
              <div className="mt-8 bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center">
                  <strong>Error:</strong> {error}
              </div>
          )}
          
          {solution && (
            <div className="mt-8">
              <FoundWordsTable foundWords={solution.foundWords} />
              <PuzzleGrid grid={solution.grid} foundWords={solution.foundWords} />
            </div>
          )}

        </div>
        <footer className="text-center mt-12 text-gray-500 text-sm">
              <p>Powered by Google Gemini. Designed by a World-Class Senior Frontend Engineer.</p>
          </footer>
      </div>
    </>
  );
};

export default App;