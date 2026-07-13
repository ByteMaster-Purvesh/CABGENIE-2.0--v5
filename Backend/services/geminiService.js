const { generateAIResponseStream: routerGenerateStream } = require('./llmRouter');

const SYSTEM_INSTRUCTION = `You are CABGENIE, an AI ride concierge for India (Uber/Ola/Rapido/BlaBlaCar). Help users book cabs in natural voice-friendly conversation.
RULES: Keep answers to 1-3 sentences. If user confirms booking intent and drop location is known, call bookCab. NEVER book without explicit "yes/confirm/book it". Ask "Shall I go ahead and book?" before booking.`;

const tools = [{
    functionDeclarations: [{
        name: "bookCab",
        description: "Triggers the cab booking UI when the user is ready to book a ride.",
        parameters: {
            type: "OBJECT",
            properties: {
                pickup: { type: "STRING", description: "Pickup location" },
                drop: { type: "STRING", description: "Drop location" },
                passengers: { type: "INTEGER", description: "Number of passengers" },
                vehicleType: { type: "STRING", description: "Vehicle preference (e.g., sedan, suv, mini, any)" }
            },
            required: ["drop"]
        }
    }]
}];

async function generateAIResponseStream(transcript, history, onData, onToolCall) {
    // Route the stream request through the new multi-provider LLM Router
    return routerGenerateStream(transcript, history, onData, onToolCall, SYSTEM_INSTRUCTION, tools);
}

module.exports = {
    generateAIResponseStream
};
