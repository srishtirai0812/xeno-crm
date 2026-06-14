import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY!
);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});

const parseJSON = <T>(text: string, fallback: T): T => {
  try {
    const clean = text
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    return JSON.parse(clean) as T;
  } catch {
    return fallback;
  }
};

const askGemini = async (

prompt: string

): Promise<string> => {

try {

const result =

await model.generateContent(

prompt

);

return result.response.text();

}

catch(error){

console.error(

'Gemini Error:',

error

);

return

'AI service temporarily unavailable';

}

};

export const generateCampaignCopy = async (params: {
  productName: string;
  segmentName: string;
  channel: string;
  tone: string;
  goal: string;
}): Promise<{ subject?: string; body: string }> => {

  const {
    productName,
    segmentName,
    channel,
    tone,
    goal
  } = params;

  const prompt = `You are a senior marketing copywriter.

Write a ${channel} message.

Product: ${productName}

Target Segment: ${segmentName}

Tone: ${tone}

Goal: ${goal}

Use {{name}} as customer name.

Rules:

- SMS and WhatsApp: under 160 chars

- Email: return subject and body

- Include CTA

Respond ONLY as JSON:

{
"subject":"...",
"body":"..."
}`;

  const text = await askGemini(prompt);

  return parseJSON(text, {
    body: text
  });
};

export const generateSegmentName = async (
  rules: object
): Promise<{
  name: string;
  description: string;
}> => {

  const prompt = `

Generate a short customer segment name.

Rules:

${JSON.stringify(rules,null,2)}

Respond ONLY JSON

{

"name":"...",

"description":"..."

}

`;

  const text = await askGemini(prompt);

  return parseJSON(text, {

    name: "Custom Segment",

    description:

      "AI-generated customer segment"

  });

};

export const getNextBestAction = async (

customer: {

name: string;

total_spent: number;

visit_count: number;

last_purchase_date:

string | null;

loyalty_points: number;

churn_risk: string;

}

): Promise<{

action:string;

reason:string;

priority:

'high'

|

'medium'

|

'low'

}> => {

const daysSince=

customer.last_purchase_date

?

Math.floor(

(

Date.now()

-

new Date(

customer.last_purchase_date

).getTime()

)

/

86400000

)

:

999;

const prompt=

`

You are CRM AI.

Customer:

Name:

${customer.name}

Spent:

₹${customer.total_spent}

Visits:

${customer.visit_count}

Days since purchase:

${daysSince}

Loyalty:

${customer.loyalty_points}

Risk:

${customer.churn_risk}

Suggest:

{

"action":"",

"reason":"",

"priority":""

}

`;

const text=

await askGemini(prompt);

return parseJSON(

text,

{

action:

"Review manually",

reason:

"AI unavailable",

priority:

"low"

}

);

};

export const nlToSegmentRules=

async(

query:string

):Promise<object>=>{

const prompt=

`

Convert this

customer filter

to JSON.

Query:

"${query}"

Fields:

total_spent

visit_count

last_purchase_date

loyalty_points

churn_risk

city

Operators:

gt

lt

gte

lte

eq

neq

in

days_ago_gt

days_ago_lt

Respond:

{

"match":"all",

"conditions":[]

}

`;

const text=

await askGemini(prompt);

return parseJSON(

text,

{

match:'all',

conditions:[]

}

);

};

export const generateChurnInsight=

async(

stats:{

highRisk:number;

mediumRisk:number;

totalCustomers:number;

avgDaysSinceLastPurchase:number;

}

):Promise<string>=>{

const prompt=

`

You are

CRM analyst.

Metrics:

High Risk:

${stats.highRisk}

Medium Risk:

${stats.mediumRisk}

Total:

${stats.totalCustomers}

Average Days:

${stats.avgDaysSinceLastPurchase}

Write exactly

2 sentences.

`;

const text=

await askGemini(prompt);

return text.trim();

};

export const generateSegmentInsight=

async(

stats:any

)=>{

const prompt=

`

You are

CRM analyst.

Customers:

${stats.total_customers}

Average Spend:

₹${stats.avg_spent}

High Risk:

${stats.high_risk}

Medium Risk:

${stats.medium_risk}

Low Risk:

${stats.low_risk}

Write

2 sentences

of business insight.

`;

const text=

await askGemini(

prompt

);

return text;

}

