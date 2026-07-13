const sdk = require("@deepgram/sdk");
console.log("SDK version: 5.3.0");
console.log("Exported keys:", JSON.stringify(Object.keys(sdk)));

// Check for common constructors/functions
const keys = ["createClient", "DeepgramClient", "Deepgram", "default"];
keys.forEach(k => {
    console.log(`  ${k}: ${typeof sdk[k]}`);
});

// Check default export
if (sdk.default) {
    console.log("Default export keys:", JSON.stringify(Object.keys(sdk.default)));
}
