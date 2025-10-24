import {
  useOCR,
  OCR_ENGLISH,
//@ts-ignore
  DETECTOR_CRAFT_800,
//@ts-ignore

  RECOGNIZER_EN_CRNN_512,
//@ts-ignore

  RECOGNIZER_EN_CRNN_256,
//@ts-ignore

  RECOGNIZER_EN_CRNN_128,
} from 'react-native-executorch';

export interface MilkTestResults {
  fat?: string;
  snf?: string;
  density?: string;
  protein?: string;
  lactose?: string;
  addedWater?: string;
  confidence?: number;
  rawText?: string;
}

export interface OCRProcessorState {
  isReady: boolean;
  isProcessing: boolean;
  error: string | null;
  downloadProgress: number;
}

// Production OCR Processor with multiple fallback strategies
export const useMilkOCR = () => {
  // Try simplified API first, fallback to detailed configuration
  const simpleModel = useOCR({ model: OCR_ENGLISH });
  
  // For detailed configuration (if simple API fails)
  const detailedModel = useOCR({
//@ts-ignore

    detectorSource: DETECTOR_CRAFT_800,
    recognizerSources: {
      recognizerLarge: RECOGNIZER_EN_CRNN_512,
      recognizerMedium: RECOGNIZER_EN_CRNN_256,
      recognizerSmall: RECOGNIZER_EN_CRNN_128,
    },
    language: 'en',
  });

  // Use whichever model is available and ready
  const activeModel = simpleModel.isReady ? simpleModel : detailedModel;

  const processImage = async (imageUri: string): Promise<MilkTestResults> => {
    try {
      if (!activeModel.isReady) {
        throw new Error('OCR model is not ready. Please wait for initialization.');
      }

      console.log('🔍 Starting ExecuTorch OCR processing...');
      
      const startTime = Date.now();
      const detections = await activeModel.forward(imageUri);
      const processingTime = Date.now() - startTime;

      console.log(`✅ OCR completed in ${processingTime}ms`);
      console.log(`📊 Found ${detections.length} text detections`);

      if (detections.length === 0) {
        throw new Error('No text detected in the image. Please ensure the EKOMILK display is clear and well-lit.');
      }

      // Combine all detected text with confidence scores
      const combinedResults = combineDetections(detections);
      console.log('📝 Combined OCR text:', combinedResults.rawText);

      // Parse EKOMILK specific format
      const parsedResults = parseEKOMILKText(combinedResults.rawText);
      parsedResults.confidence = combinedResults.confidence;

      // Validate critical fields
      if (!parsedResults.fat || !parsedResults.snf) {
        console.warn('⚠️ Critical fields (FAT/SNF) not detected reliably');
        parsedResults.confidence = Math.max(parsedResults.confidence || 0, 0.3);
      }

      return parsedResults;

    } catch (error) {
      console.error('❌ ExecuTorch OCR Error:', error);
//@ts-ignore
      
      if (error.message.includes('No text detected')) {
        throw error;
//@ts-ignore

      } else if (error.message.includes('not ready')) {
        throw new Error('OCR engine is still initializing. Please wait a moment and try again.');
      } else {
//@ts-ignore

        throw new Error(`OCR processing failed: ${error.message}. Please try with a clearer image.`);
      }
    }
  };

  const combineDetections = (detections: any[]): { rawText: string; confidence: number } => {
    let combinedText = '';
    let totalConfidence = 0;
    let validDetections = 0;

    // Sort detections by confidence score (highest first)
    const sortedDetections = detections
      .filter(det => det.text && det.text.trim().length > 0)
      .sort((a, b) => b.score - a.score);

    for (const detection of sortedDetections) {
      const text = detection.text.trim();
      if (text.length >= 1) { // Even single characters can be important for milk tests
        combinedText += text + ' ';
        totalConfidence += detection.score;
        validDetections++;
      }
    }

    const averageConfidence = validDetections > 0 ? totalConfidence / validDetections : 0;
    
    return {
      rawText: combinedText.trim().toLowerCase(),
      confidence: Math.min(averageConfidence, 0.95)
    };
  };

  return {
    processImage,
    isReady: activeModel.isReady,
    isProcessing: activeModel.isGenerating,
    error: activeModel.error,
    downloadProgress: activeModel.downloadProgress,
    state: {
      isReady: activeModel.isReady,
      isProcessing: activeModel.isGenerating,
      error: activeModel.error,
      downloadProgress: activeModel.downloadProgress,
    } as OCRProcessorState
  };
};

// Advanced EKOMILK text parser with multiple validation strategies
const parseEKOMILKText = (text: string): MilkTestResults => {
  const results: MilkTestResults = {
    rawText: text,
    confidence: 0.5
  };

  console.log('🧪 Parsing EKOMILK text:', text);

  // Strategy 1: Direct pattern matching (most reliable)
  const patternResults = extractWithPatterns(text);
  
  // Strategy 2: Number sequence analysis
  const numberResults = extractNumberSequence(text);
  
  // Strategy 3: Line-based parsing for structured data
  const lineResults = parseLineStructure(text);

  // Strategy 4: Contextual number assignment
  const contextualResults = extractContextualNumbers(text);

  // Combine results with weighted confidence
  const allResults = [
    { results: patternResults, weight: 0.4 },
    { results: numberResults, weight: 0.3 },
    { results: lineResults, weight: 0.2 },
    { results: contextualResults, weight: 0.1 }
  ];

  // Merge results preferring higher confidence strategies
  const mergedResults = mergeResults(allResults);
  Object.assign(results, mergedResults);

  // Final validation and confidence calculation
  results.confidence = calculateFinalConfidence(results);

  console.log('🎯 Final parsed results:', results);
  return results;
};

const extractWithPatterns = (text: string): MilkTestResults => {
  const results: MilkTestResults = {};
  
  // Enhanced patterns for EKOMILK MILKANA KAM98-2A
  const patterns = {
    fat: /fat[:\s]*([\d.]+)/i,
    snf: /snf[:\s]*([\d.]+)/i,
    density: /density[:\s]*([\d.]+)/i,
    protein: /protein[:\s]*([\d.]+)/i,
    water: /water[:\s]*([\d.]+)/i,
    lactose: /lactose[:\s]*([\d.]+)/i,
    // Common OCR variations
    fatAlt: /fat\s*[=]?\s*([\d.]+)/i,
    snfAlt: /snf\s*[=]?\s*([\d.]+)/i,
  };

  Object.entries(patterns).forEach(([key, pattern]) => {
    const match = text.match(pattern);
    if (match && match[1]) {
      const fieldName = key.replace('Alt', ''); // Remove Alt suffix
//@ts-ignore

      results[fieldName as keyof MilkTestResults] = match[1];
    }
  });

  return results;
};

const extractNumberSequence = (text: string): MilkTestResults => {
  const numbers = extractValidNumbers(text);
  const results: MilkTestResults = {};

  // EKOMILK typical format: FAT SNF DENSITY on one line, WATER PROTEIN on next
  if (numbers.length >= 5) {
    // Most common structure: FAT, SNF, DENSITY, WATER, PROTEIN
    results.fat = numbers[0];
    results.snf = numbers[1];
    results.density = numbers[2];
    results.addedWater = numbers[3];
    results.protein = numbers[4];
  } else if (numbers.length >= 3) {
    // Minimum required structure
    results.fat = numbers[0];
    results.snf = numbers[1];
    results.density = numbers[2];
  } else if (numbers.length >= 2) {
    // Basic structure
    results.fat = numbers[0];
    results.snf = numbers[1];
  }

  return results;
};

const parseLineStructure = (text: string): MilkTestResults => {
  const results: MilkTestResults = {};
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Look for lines that contain the main data sequence
//@ts-ignore

    if (this.isLikelyDataLine(line)) {
      const numbers = extractValidNumbers(line);
      
      if (numbers.length >= 3) {
        results.fat = numbers[0];
        results.snf = numbers[1];
        results.density = numbers[2];
        
        // Check next line for water and protein
        if (i + 1 < lines.length) {
          const nextNumbers = extractValidNumbers(lines[i + 1]);
          if (nextNumbers.length >= 2) {
            results.addedWater = nextNumbers[0];
            results.protein = nextNumbers[1];
          }
        }
        break;
      }
    }
  }

  return results;
};

const extractContextualNumbers = (text: string): MilkTestResults => {
  const numbers = extractValidNumbers(text);
  const results: MilkTestResults = {};

  // Assign numbers based on typical milk analysis ranges
  numbers.forEach((num, index) => {
    const value = parseFloat(num);
    
    // FAT: Typically 2.5-6.0%
    if (!results.fat && value >= 2.5 && value <= 6.0) {
      results.fat = num;
    } 
    // SNF: Typically 8.0-9.5%
    else if (!results.snf && value >= 8.0 && value <= 9.5) {
      results.snf = num;
    }
    // DENSITY: Could be 1.028-1.034 or displayed as 28-34
    else if (!results.density && (value >= 1.02 && value <= 1.04 || value >= 28 && value <= 34)) {
      results.density = num;
    }
    // WATER: Typically higher values for added water detection
    else if (!results.addedWater && value > 10 && value <= 100) {
      results.addedWater = num;
    }
    // PROTEIN: Typically 2.8-3.5%
    else if (!results.protein && value >= 2.8 && value <= 3.5) {
      results.protein = num;
    }
    // Default assignment by position if no range matches
    else {
      if (index === 0 && !results.fat) results.fat = num;
      else if (index === 1 && !results.snf) results.snf = num;
      else if (index === 2 && !results.density) results.density = num;
      else if (index === 3 && !results.addedWater) results.addedWater = num;
      else if (index === 4 && !results.protein) results.protein = num;
    }
  });

  return results;
};

const extractValidNumbers = (text: string): string[] => {
  // Extract numbers with decimals, handling various formats
  const numberMatches = text.match(/[\d]+[.,]?[\d]*/g);
  if (!numberMatches) return [];
  
  // Normalize and validate numbers
  return numberMatches
    .map(num => num.replace(',', '.')) // Normalize decimal separator
    .filter(num => {
      const value = parseFloat(num);
      return !isNaN(value) && value > 0 && value < 100; // Reasonable milk test range
    })
    .sort((a, b) => parseFloat(b) - parseFloat(a)); // Sort by value (helps with pattern matching)
};

const isLikelyDataLine = (line: string): boolean => {
  // A data line typically has multiple numbers and minimal text
  const numbers = extractValidNumbers(line);
  const textRatio = line.replace(/[\d\s.,]/g, '').length / line.length;
  
  return numbers.length >= 2 && textRatio < 0.3; // At least 2 numbers and mostly numeric
};

const mergeResults = (resultSets: Array<{results: MilkTestResults, weight: number}>): MilkTestResults => {
  const merged: MilkTestResults = {};
  const fieldConfidences: { [key: string]: number } = {};

  // Weighted merging based on strategy confidence
  resultSets.forEach(({ results, weight }) => {
    Object.entries(results).forEach(([key, value]) => {
        
      if (value && value !== '') {
//@ts-ignore

        if (!merged[key] || (fieldConfidences[key] || 0) < weight) {
          merged[key as keyof MilkTestResults] = value;
          fieldConfidences[key] = weight;
        }
      }
    });
  });

  return merged;
};

const calculateFinalConfidence = (results: MilkTestResults): number => {
  let confidence = 0.3; // Base confidence
  
  // Field presence scoring
  if (results.fat) confidence += 0.2;
  if (results.snf) confidence += 0.2;
  if (results.density) confidence += 0.1;
  if (results.addedWater) confidence += 0.1;
  if (results.protein) confidence += 0.1;

  // Critical field validation bonus
  if (results.fat && results.snf) confidence += 0.2;

  // Range validation (additional confidence for realistic values)
  if (results.fat) {
    const fatValue = parseFloat(results.fat);
    if (fatValue >= 2.5 && fatValue <= 6.0) confidence += 0.1;
  }

  if (results.snf) {
    const snfValue = parseFloat(results.snf);
    if (snfValue >= 8.0 && snfValue <= 9.5) confidence += 0.1;
  }

  return Math.min(confidence, 0.95);
};

// Manual entry fallback with validation
export const createManualEntry = (results: Partial<MilkTestResults>): MilkTestResults => {
  // Validate manual entries
  const validatedResults: MilkTestResults = {
    fat: validateNumber(results.fat) ? results.fat : '',
    snf: validateNumber(results.snf) ? results.snf : '',
    density: validateNumber(results.density) ? results.density : '',
    protein: validateNumber(results.protein) ? results.protein : '',
    lactose: validateNumber(results.lactose) ? results.lactose : '',
    addedWater: validateNumber(results.addedWater) ? results.addedWater : '',
    confidence: 1.0, // Manual entry is 100% confident (user verified)
  };

  return validatedResults;
};

const validateNumber = (value: string | undefined): boolean => {
  if (!value) return false;
  const num = parseFloat(value);
  return !isNaN(num) && num >= 0 && num < 100;
};

// Utility function to check if OCR is supported
export const isOCRSupported = (): boolean => {
  try {
    // Check if required exports are available
    return !!(OCR_ENGLISH || (DETECTOR_CRAFT_800 && RECOGNIZER_EN_CRNN_512));
  } catch (error) {
    console.warn('OCR not supported in this environment');
    return false;
  }
};

export default useMilkOCR;