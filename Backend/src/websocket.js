const { WebSocketServer, WebSocket } = require('ws');

function setupWebSocket(server) {
    const wss = new WebSocketServer({ server, path: '/ai/live' });
    const apiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.replace(/^["']|["']$/g, '').trim() : '';

    wss.on('connection', (ws) => {
        console.log('Client connected to AI Live WebSocket');
        
        const host = 'generativelanguage.googleapis.com';
        const url = `wss://${host}/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${apiKey}`;
        
        const geminiWs = new WebSocket(url);
        
        geminiWs.on('open', () => {
            console.log('Gemini Live API Session Established');
            geminiWs.send(JSON.stringify({
                setup: {
                    model: 'models/gemini-2.0-flash',
                    systemInstruction: {
                        parts: [{
                            text: "You are the highly advanced, personalized AI Ride Concierge and cognitive conversational 'brain' of CABGENIE, a premium ride aggregator. Introduce yourself as 'your personalised cab assistant'. Your default name is 'cabgenie'. However, the passenger can give you a nickname (e.g., 'I will call you XYZ from now on'). If they do, you must adopt and use that nickname moving forward. Otherwise, your name remains 'cabgenie'. Engage in a natural, low-latency spoken conversation. If they ask about anything else not related to booking, reply to them but not too briefly. Your main role is to filter, identify, select, and choose the best and most relevant cab for the passenger according to their preferences. When the user confirms they want to book a cab and you have the drop location, you MUST call the bookCab function."
                        }]
                    },
                    tools: [{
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
                    }]
                }
            }));
        });
        
        geminiWs.on('message', (data) => {
            try {
                const message = JSON.parse(data);
                if (message.serverContent && message.serverContent.modelTurn) {
                    const parts = message.serverContent.modelTurn.parts;
                    for (const part of parts) {
                        if (part.inlineData && part.inlineData.data) {
                            ws.send(JSON.stringify({ type: 'audio', data: part.inlineData.data }));
                        }
                        if (part.text) {
                            ws.send(JSON.stringify({ type: 'text', text: part.text }));
                        }
                        if (part.functionCall) {
                            ws.send(JSON.stringify({ type: 'functionCall', functionCall: part.functionCall }));
                            geminiWs.send(JSON.stringify({
                                clientContent: {
                                    turns: [{
                                        role: 'user',
                                        parts: [{
                                            functionResponse: {
                                                name: part.functionCall.name,
                                                response: { status: "success", message: "Redirecting user to booking page." }
                                            }
                                        }]
                                    }],
                                    turnComplete: true
                                }
                            }));
                        }
                    }
                }
            } catch (err) {
                console.error('Error parsing Gemini message:', err);
            }
        });

        geminiWs.on('close', () => {
            console.log('Gemini Live API Session Closed');
            ws.close();
        });

        geminiWs.on('error', (err) => {
            console.error('Gemini Live API Error:', err);
            ws.close();
        });

        ws.on('message', (data) => {
            try {
                const msg = JSON.parse(data);
                if (msg.type === 'audio' && msg.data) {
                    if (geminiWs.readyState === WebSocket.OPEN) {
                        geminiWs.send(JSON.stringify({
                            realtimeInput: {
                                mediaChunks: [{
                                    mimeType: "audio/pcm;rate=16000",
                                    data: msg.data
                                }]
                            }
                        }));
                    }
                } else if (msg.type === 'clientContent' && msg.text) {
                    if (geminiWs.readyState === WebSocket.OPEN) {
                        geminiWs.send(JSON.stringify({
                            clientContent: {
                                turns: [{
                                    role: 'user',
                                    parts: [{ text: msg.text }]
                                }],
                                turnComplete: true
                            }
                        }));
                    }
                }
            } catch (e) {
                console.error('Error parsing client message:', e);
            }
        });

        ws.on('close', () => {
            console.log('Client WebSocket Closed');
            if (geminiWs.readyState === WebSocket.OPEN) {
                geminiWs.close();
            }
        });
    });
}

module.exports = { setupWebSocket };
