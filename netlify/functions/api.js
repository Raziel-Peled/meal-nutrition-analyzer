exports.handler = async function (event) {
    // אישור בקשות POST בלבד
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method Not Allowed' })
        };
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'חסר מפתח GEMINI_API_KEY בהגדרות הסביבה של Netlify' })
        };
    }

    try {
        const { image } = JSON.parse(event.body);
        if (!image) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'לא התקבלה תמונה לניתוח' })
            };
        }

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${apiKey}`;

        const payload = {
            contents: [{
                parts: [
                    { text: "אתה תזונאי מומחה. נתח את מנת האוכל שבתמונה והחזר את הערכים התזונתיים המשוערים שלה בעברית." },
                    {
                        inlineData: {
                            mimeType: "image/jpeg",
                            data: image
                        }
                    }
                ]
            }],
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "OBJECT",
                    properties: {
                        dish_name: { type: "STRING", description: "שם המנה" },
                        calories: { type: "STRING", description: "כמות הקלוריות המשוערת, למשל '450 קלוריות'" },
                        proteins: { type: "STRING", description: "כמות החלבונים, למשל '30 גרם'" },
                        carbohydrates: { type: "STRING", description: "כמות הפחמימות, למשל '40 גרם'" }
                    },
                    required: ["dish_name", "calories", "proteins", "carbohydrates"]
                }
            }
        };

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error?.message || 'שגיאה בתקשורת מול Gemini');
        }

        const result = await response.json();
        const rawText = result.candidates[0].content.parts[0].text;

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: rawText
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: error.message })
        };
    }
};