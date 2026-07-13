const textToSpeech = require('@google-cloud/text-to-speech');

const client = new textToSpeech.TextToSpeechClient();

async function generateTTS(text) {
    const request = {
        input: { text: text },
        voice: { languageCode: 'en-US', name: 'en-US-Journey-O' },
        audioConfig: { audioEncoding: 'MP3' },
    };

    const [response] = await client.synthesizeSpeech(request);
    return response.audioContent;
}

module.exports = {
    generateTTS
};
