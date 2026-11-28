/**
 * 🤖 Advanced AI Gateway for FarmConnect
 * Routes AI prompts through the secure backend proxy with multi-model Gemini fallback.
 */
import { smartFetch } from './api-config';

export const getAIResponse = async (query, userContext = {}) => {
    try {
        const history = Array.isArray(userContext.history) ? userContext.history.slice(-6) : [];
        const responseData = await smartFetch('ai', { prompt: query, history });

        if (responseData && responseData.candidates && responseData.candidates[0]?.content?.parts?.[0]?.text) {
            return {
                provider: 'AgriQion Assistant',
                text: responseData.candidates[0].content.parts[0].text
            };
        }

        console.warn("AI Gateway: Unexpected response structure", responseData);
        return null;
    } catch (e) {
        console.error("AI Gateway Error:", e);
        return null;
    }
};
