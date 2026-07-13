const { GoogleGenAI } = require('@google/genai');
const OpenAI = require('openai');

const geminiClient = new GoogleGenAI({ 
    apiKey: process.env.GEMINI_API_KEY || 'dummy-key-placeholder' 
});

const openaiClient = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'dummy-key-placeholder'
});

/**
 * Checks if an error is a quota / rate limit error that warrants falling back.
 */
function isQuotaError(error) {
    if (!error) return false;
    const errorText = JSON.stringify(error) + (error.message || '');
    return errorText.includes('429') || 
           errorText.includes('RESOURCE_EXHAUSTED') || 
           errorText.includes('quota') ||
           errorText.includes('rate limit') ||
           errorText.includes('503') ||
           errorText.includes('UNAVAILABLE') ||
           errorText.includes('high demand');
}

/**
 * Transforms Gemini contents array into OpenAI messages array
 */
function transformToOpenAIMessages(systemPrompt, geminiContents) {
    const messages = [];
    if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
    }
    
    for (const msg of geminiContents) {
        const role = msg.role === 'model' ? 'assistant' : 'user';
        const text = msg.parts.map(p => p.text).join('\n');
        messages.push({ role, content: text });
    }
    return messages;
}

/**
 * Transforms Gemini tools array into OpenAI tools array
 */
function transformToOpenAITools(geminiTools) {
    if (!geminiTools || !geminiTools.length) return undefined;
    
    const openaiTools = [];
    for (const group of geminiTools) {
        if (!group.functionDeclarations) continue;
        for (const fn of group.functionDeclarations) {
            openaiTools.push({
                type: 'function',
                function: {
                    name: fn.name,
                    description: fn.description,
                    parameters: fn.parameters // Gemini's subset of JSON schema is usually compatible
                }
            });
        }
    }
    return openaiTools;
}

/**
 * Generate Structured Content (Used by REST API - ai.controller.js)
 * Falls back to OpenAI if Gemini hits a limit.
 */
async function generateStructuredContent(options) {
    const { contents, systemInstruction, responseSchema, temperature } = options;
    
    try {
        console.log(`🤖 LLM Router: Attempting Gemini (gemini-2.5-flash)`);
        const response = await geminiClient.models.generateContent({
            model: 'gemini-2.5-flash',
            contents,
            config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema,
                temperature: temperature || 0.8,
            }
        });
        
        console.log(`✅ LLM Router: Success with Gemini`);
        return response;
        
    } catch (error) {
        if (isQuotaError(error)) {
            console.warn(`⚠️ LLM Router: Gemini quota exceeded (${error.message}). Falling back to OpenAI.`);
            
            try {
                // Prepare OpenAI payload
                const messages = transformToOpenAIMessages(systemInstruction, contents);
                
                const response = await openaiClient.chat.completions.create({
                    model: 'gpt-4o-mini',
                    messages,
                    temperature: temperature || 0.8,
                    response_format: { type: 'json_object' } // Using JSON mode (ensure system prompt instructs JSON)
                });
                
                const content = response.choices?.[0]?.message?.content || '{}';
                console.log(`✅ LLM Router: Success with OpenAI Fallback`);
                
                // Return in the format expected by the caller (Gemini SDK format)
                return { text: content };
                
            } catch (openaiError) {
                console.error(`❌ LLM Router: OpenAI fallback also failed:`, openaiError.message);
                throw openaiError; // Both failed
            }
        }
        
        // If it's not a quota error, just throw the original Gemini error
        console.error(`❌ LLM Router: Gemini failed (non-quota):`, error.message);
        throw error;
    }
}

/**
 * Generate AI Response Stream (Used by Voice/Streaming endpoints if needed)
 * Falls back to OpenAI if Gemini hits a limit.
 */
async function generateAIResponseStream(transcript, history, onData, onToolCall, systemInstruction, tools) {
    try {
        console.log(`🤖 LLM Router: Streaming via Gemini`);
        
        const contents = history.map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));
        contents.push({ role: 'user', parts: [{ text: transcript }] });

        const responseStream = await geminiClient.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents,
            config: {
                systemInstruction,
                tools: tools
            }
        });

        let fullText = "";
        for await (const chunk of responseStream) {
            if (chunk.functionCalls && chunk.functionCalls.length > 0) {
                onToolCall(chunk.functionCalls[0]);
            }
            if (chunk.text) {
                fullText += chunk.text;
                onData(chunk.text);
            }
        }
        return fullText;

    } catch (error) {
        if (isQuotaError(error)) {
            console.warn(`⚠️ LLM Router: Gemini stream quota exceeded. Falling back to OpenAI.`);
            
            const messages = [
                { role: "system", content: systemInstruction },
                ...history.map(msg => ({ role: msg.role, content: msg.content })),
                { role: "user", content: transcript }
            ];
            
            const openaiTools = transformToOpenAITools(tools);
            
            const stream = await openaiClient.chat.completions.create({
                model: "gpt-4o-mini",
                messages,
                stream: true,
                tools: openaiTools
            });

            let fullText = "";
            let functionArgs = "";
            let functionName = "";

            for await (const chunk of stream) {
                const delta = chunk.choices?.[0]?.delta;
                if (!delta) continue;

                // Handle Tool Calls in OpenAI Stream
                if (delta.tool_calls && delta.tool_calls.length > 0) {
                    const tc = delta.tool_calls[0];
                    if (tc.function?.name) functionName = tc.function.name;
                    if (tc.function?.arguments) functionArgs += tc.function.arguments;
                }
                
                // Handle text
                const text = delta.content || "";
                if (text) {
                    fullText += text;
                    onData(text);
                }
            }

            // Dispatch completed tool call if any
            if (functionName && functionArgs) {
                try {
                    const argsObj = JSON.parse(functionArgs);
                    onToolCall({ name: functionName, args: argsObj });
                } catch(e) {
                    console.error("Failed to parse OpenAI tool arguments", e);
                }
            }

            return fullText;
        }

        throw error;
    }
}

/**
 * Simple unstructured completion wrapper for announcements.
 */
async function generateSimpleContent(options) {
    const { contents, systemInstruction, temperature } = options;
    // For simplicity, just wrap it through the structured generator without schema
    return generateStructuredContent({
        contents,
        systemInstruction,
        temperature,
        responseSchema: undefined // Omitting schema disables strict JSON
    });
}

module.exports = {
    generateStructuredContent,
    generateSimpleContent,
    generateAIResponseStream
};
