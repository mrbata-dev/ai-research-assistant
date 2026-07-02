const { Ollama } = require("ollama");
const fs = require("fs");
const path = require("path");

async function main() {
    const ollama = new Ollama();

    const response = await ollama.chat({
        model: "nemotron-3-ultra:cloud",
        messages: [
            {
                role: "user",
                content: "Create a Next.js app/page.tsx. Return only the React code.",
            },
        ],
    });

    const outputDir = path.join(process.cwd(), "app");
    fs.mkdirSync(outputDir, { recursive: true });

    fs.writeFileSync(
        path.join(outputDir, "page.tsx"),
        response.message.content
    );

    console.log("✅ app/page.tsx created");
}

main().catch(console.error);