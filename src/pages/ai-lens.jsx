import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, AlertCircle, History, Download, X, Loader, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';
import { smartFetch } from '../lib/api-config';

const AILensPage = () => {
    const [activeTab, setActiveTab] = useState('scan');
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [uploadedImage, setUploadedImage] = useState(null);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [scanHistory, setScanHistory] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('farmconnect_ai_lens_history') || '[]');
        } catch {
            return [];
        }
    });
    const fileInputRef = useRef(null);
    const cameraInputRef = useRef(null);

    useEffect(() => {
        try {
            localStorage.setItem('farmconnect_ai_lens_history', JSON.stringify(scanHistory.slice(0, 8)));
        } catch {
            // Quota fallback: store metadata without large base64 images
            try {
                const lite = scanHistory.slice(0, 8).map(({ imageData, ...rest }) => rest);
                localStorage.setItem('farmconnect_ai_lens_history', JSON.stringify(lite));
            } catch {}
        }
    }, [scanHistory]);

    const handleFileUpload = (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result);
                analyzeImage(reader.result, file.name);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleCameraCapture = (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result);
                analyzeImage(reader.result, 'Camera Capture');
            };
            reader.readAsDataURL(file);
        }
    };

    const analyzeImage = async (imageData, fileName) => {
        setIsLoading(true);
        setErrorMsg('');
        setAnalysisResult(null);

        try {
            const mimeMatch = imageData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
            const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
            const base64Data = imageData.includes(',') ? imageData.split(',')[1] : imageData;

            const analysis = await smartFetch('analyze-image', { imageBase64: base64Data, mimeType });

            if (!analysis || analysis.error) {
                throw new Error(analysis?.error || 'Could not analyze this photo right now. Please try again.');
            }

            if (String(analysis['Crop Name'] || '').toLowerCase() === 'invalid') {
                setErrorMsg('This image does not appear to be a plant or crop. Please upload a clear photo of a leaf, stem, or crop.');
                return;
            }

            const disease = analysis['Disease/Pest'] || 'None';
            const isHealthy = String(disease).toLowerCase() === 'none';
            const treatmentArr = Array.isArray(analysis['Treatment'])
                ? analysis['Treatment'].filter(Boolean)
                : (analysis['Treatment'] ? [String(analysis['Treatment'])] : ['Maintain regular crop monitoring.']);
            const preventionArr = Array.isArray(analysis['Prevention'])
                ? analysis['Prevention'].filter(Boolean)
                : (analysis['Prevention'] ? [String(analysis['Prevention'])] : ['Follow balanced fertilization and field hygiene.']);

            const detections = [{
                type: isHealthy ? 'Crop' : 'Disease',
                name: isHealthy ? (analysis['Crop Name'] || 'Healthy Plant') : disease,
                confidence: parseInt(analysis['Confidence Level'], 10) || 85,
                severity: analysis['Severity'] || (isHealthy ? 'Low' : 'Moderate'),
                description: `Identified as ${analysis['Crop Name'] || 'Plant'}. ${!isHealthy ? `Detected: ${disease}.` : 'Plant appears healthy.'}`,
                treatment: treatmentArr,
                prevention: preventionArr
            }];

            const result = {
                id: Date.now(),
                fileName,
                imageData,
                model: 'AgriQion Lens',
                timestamp: new Date().toLocaleString(),
                detections
            };

            setAnalysisResult(result);
            setScanHistory(prev => [result, ...prev]);

        } catch (error) {
            console.error(error);
            setErrorMsg(error.message || 'Failed to analyze image. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const clearAnalysis = () => {
        setUploadedImage(null);
        setAnalysisResult(null);
        setErrorMsg('');
    };

    return (
        <div className="max-w-5xl mx-auto py-6">
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-nature-900 mb-2">Plant Scanner</h1>
                <p className="text-gray-600">Take or upload a plant photo to identify crops, diseases, pests, and treatments</p>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-gray-200">
                <button
                    onClick={() => setActiveTab('scan')}
                    className={cn(
                        "px-6 py-3 font-medium text-sm transition-all relative",
                        activeTab === 'scan'
                            ? "text-gray-900 border-b-2 border-nature-700"
                            : "text-gray-500 hover:text-gray-700"
                    )}
                >
                    Scan Plant
                </button>
                <button
                    onClick={() => setActiveTab('history')}
                    className={cn(
                        "px-6 py-3 font-medium text-sm transition-all relative flex items-center gap-2",
                        activeTab === 'history'
                            ? "text-gray-900 border-b-2 border-nature-700"
                            : "text-gray-500 hover:text-gray-700"
                    )}
                >
                    History
                    <span className="bg-gray-200 text-gray-700 text-xs px-2 py-0.5 rounded-full">
                        {scanHistory.length}
                    </span>
                </button>
            </div>

            {/* Scan Plant Tab */}
            {activeTab === 'scan' && (
                <div className="space-y-6">
                    {/* AI Status */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-green-50 rounded-xl">
                                <Sparkles className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-gray-900">Plant Scanner Ready</h2>
                                <p className="text-xs text-gray-500">Upload a clear JPG, PNG, or WebP photo (max 5MB) of the affected leaf or crop</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-green-700 text-xs font-bold bg-green-50 px-3 py-1.5 rounded-full">
                            <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                            Online
                        </div>
                    </div>

                    {errorMsg && (
                        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-sm font-medium flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                            <button onClick={() => setErrorMsg('')} className="p-1 hover:bg-amber-100 rounded">
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}

                    {/* Capture or Upload */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-2">Capture or Upload Image</h2>
                        <p className="text-gray-600 text-sm mb-6">Take a photo or upload an image of the affected plant</p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Open Camera */}
                            <button
                                onClick={() => cameraInputRef.current?.click()}
                                disabled={isLoading}
                                className="flex flex-col items-center justify-center gap-3 p-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200 hover:border-nature-300 hover:bg-nature-50/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Camera className="h-8 w-8 text-gray-600" />
                                <span className="font-medium text-gray-900">Open Camera</span>
                            </button>
                            <input
                                ref={cameraInputRef}
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={handleCameraCapture}
                                className="hidden"
                            />

                            {/* Upload Image */}
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isLoading}
                                className="flex flex-col items-center justify-center gap-3 p-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200 hover:border-nature-300 hover:bg-nature-50/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Upload className="h-8 w-8 text-gray-600" />
                                <span className="font-medium text-gray-900">Upload Image</span>
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </div>
                    </div>

                    {/* Loading State */}
                    {isLoading && uploadedImage && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
                            <div className="flex flex-col items-center justify-center gap-4">
                                <Loader className="h-12 w-12 text-nature-700 animate-spin" />
                                <p className="text-gray-600 font-medium">Analyzing image with AI...</p>
                            </div>
                        </div>
                    )}

                    {/* Analysis Results */}
                    {analysisResult && !isLoading && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-lg font-bold text-gray-900">Analysis Results</h2>
                                <button
                                    onClick={clearAnalysis}
                                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <X className="h-5 w-5 text-gray-600" />
                                </button>
                            </div>

                            {/* Uploaded Image */}
                            <div className="mb-6">
                                <img
                                    src={uploadedImage}
                                    alt="Analyzed plant"
                                    className="w-full max-h-80 object-contain rounded-lg border border-gray-200"
                                />
                            </div>

                            {/* Detections */}
                            <div className="space-y-4">
                                {analysisResult.detections.map((detection, index) => (
                                    <div key={index} className="border border-gray-200 rounded-xl p-5">
                                        <div className="flex items-start justify-between mb-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className={cn(
                                                        "text-xs px-2.5 py-1 rounded-full font-bold",
                                                        detection.type === 'Disease' && "bg-red-100 text-red-700",
                                                        detection.type === 'Pest' && "bg-orange-100 text-orange-700",
                                                        detection.type === 'Weed' && "bg-yellow-100 text-yellow-700",
                                                        detection.type === 'Crop' && "bg-green-100 text-green-700"
                                                    )}>
                                                        {detection.type}
                                                    </span>
                                                </div>
                                                <h3 className="text-xl font-bold text-gray-900 mb-1">
                                                    {detection.name}
                                                </h3>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-sm text-gray-600">
                                                        Confidence: <span className="font-bold text-nature-700">{detection.confidence}%</span>
                                                    </span>
                                                    {detection.severity && (
                                                        <span className={cn(
                                                            "text-xs px-2.5 py-1 rounded-full font-medium",
                                                            detection.severity === 'High' && "bg-red-100 text-red-700",
                                                            detection.severity === 'Moderate' && "bg-orange-100 text-orange-700",
                                                            detection.severity === 'Low' && "bg-yellow-100 text-yellow-700"
                                                        )}>
                                                            {detection.severity} Severity
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <p className="text-gray-700 mb-4 leading-relaxed">{detection.description}</p>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className={cn(
                                                "rounded-lg p-4",
                                                detection.type === 'Crop' ? "bg-blue-50" : "bg-red-50"
                                            )}>
                                                <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                                                    <span className={cn(
                                                        "h-1.5 w-1.5 rounded-full",
                                                        detection.type === 'Crop' ? "bg-blue-500" : "bg-red-500"
                                                    )} />
                                                    {detection.type === 'Crop' ? 'Growing Info' : 'Treatment'}
                                                </h4>
                                                <ul className="space-y-1.5">
                                                    {detection.treatment.map((step, i) => (
                                                        <li key={i} className="text-sm text-gray-700 flex gap-2">
                                                            <span className={cn(
                                                                "font-bold",
                                                                detection.type === 'Crop' ? "text-blue-500" : "text-red-500"
                                                            )}>•</span>
                                                            {step}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            <div className="bg-green-50 rounded-lg p-4">
                                                <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                                                    <span className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                                                    {detection.type === 'Crop' ? 'Best Practices' : 'Prevention'}
                                                </h4>
                                                <ul className="space-y-1.5">
                                                    {detection.prevention.map((step, i) => (
                                                        <li key={i} className="text-sm text-gray-700 flex gap-2">
                                                            <span className="text-green-500 font-bold">•</span>
                                                            {step}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-lg font-bold text-gray-900 mb-6">Scan History</h2>

                    {scanHistory.length === 0 ? (
                        <div className="text-center py-12">
                            <History className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                            <p className="text-gray-500 font-medium">No scans yet</p>
                            <p className="text-gray-400 text-sm">Your scan history will appear here</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {scanHistory.map((scan) => (
                                <div key={scan.id} className="border border-gray-200 rounded-xl p-4 hover:border-nature-300 transition-colors">
                                    <div className="flex gap-4">
                                        <img
                                            src={scan.imageData}
                                            alt={scan.fileName}
                                            className="w-24 h-24 object-cover rounded-lg border border-gray-200"
                                        />
                                        <div className="flex-1">
                                            <h3 className="font-bold text-gray-900 mb-1">{scan.fileName}</h3>
                                            <p className="text-sm text-gray-500 mb-2">{scan.timestamp}</p>
                                            <div className="flex flex-wrap gap-2">
                                                {scan.detections.map((detection, i) => (
                                                    <span key={i} className="text-xs bg-nature-100 text-nature-700 px-2.5 py-1 rounded-full font-medium">
                                                        {detection.name} ({detection.confidence}%)
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AILensPage;
