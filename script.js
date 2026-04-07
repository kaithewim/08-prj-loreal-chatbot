/* DOM elements */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const sendBtn = document.getElementById("sendBtn");

// Keep conversation history so the assistant can respond with context.
const messages = [
  {
    role: "system",
    content:
      "You are a L'Oreal beauty assistant. Answer only L'Oreal-related beauty questions: products, routines, ingredients, skin care, hair care, makeup, shade matching, and recommendations. If a question is not about L'Oreal or beauty, politely refuse in 1 short sentence, then suggest asking about a L'Oreal product or routine.",
  },
];

const OFF_TOPIC_REPLY =
  "I can only help with L'Oreal beauty topics. Please ask about L'Oreal products, routines, ingredients, or recommendations.";

// Basic topic filter so unrelated prompts are politely refused before API calls.
function isBeautyRelated(prompt) {
  const lowerPrompt = prompt.toLowerCase();
  const allowedKeywords = [
    "loreal",
    "l'oreal",
    "product",
    "routine",
    "beauty",
    "skin",
    "skincare",
    "hair",
    "haircare",
    "makeup",
    "serum",
    "cleanser",
    "moisturizer",
    "sunscreen",
    "foundation",
    "mascara",
    "shampoo",
    "conditioner",
    "ingredient",
    "shade",
    "recommend",
  ];

  return allowedKeywords.some((keyword) => lowerPrompt.includes(keyword));
}

// Small helper to add a message bubble in the chat window.
function addMessage(role, text) {
  const messageEl = document.createElement("div");
  messageEl.classList.add("msg");
  messageEl.classList.add(role === "user" ? "user" : "ai");
  messageEl.textContent = `${role === "user" ? "You" : "L'Oreal Advisor"}: ${text}`;
  chatWindow.appendChild(messageEl);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

async function getChatbotReply() {
  // Send requests to your Cloudflare Worker endpoint.
  const response = await fetch(CLOUDFLARE_WORKER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages,
    }),
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// Set initial message
addMessage(
  "ai",
  "Hello! Ask me about L'Oreal products, routines, and personalized beauty recommendations.",
);

/* Handle form submit */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const prompt = userInput.value.trim();
  if (!prompt) {
    return;
  }

  addMessage("user", prompt);

  if (!isBeautyRelated(prompt)) {
    addMessage("assistant", OFF_TOPIC_REPLY);
    userInput.value = "";
    return;
  }

  messages.push({ role: "user", content: prompt });

  userInput.value = "";
  sendBtn.disabled = true;
  sendBtn.setAttribute("aria-busy", "true");

  try {
    const reply = await getChatbotReply();
    addMessage("assistant", reply);
    messages.push({ role: "assistant", content: reply });
  } catch (error) {
    addMessage(
      "assistant",
      "Sorry, I could not connect right now. Please check your Cloudflare Worker URL and try again.",
    );
    console.error(error);
  } finally {
    sendBtn.disabled = false;
    sendBtn.removeAttribute("aria-busy");
  }
});
