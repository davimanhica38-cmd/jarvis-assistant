const response = document.getElementById("response");
const voiceStatus = document.getElementById("voiceStatus");
const commandInput = document.getElementById("command");

let recognition;
let listening = false;

// MEMÓRIA PERSISTENTE
const MEMORY_KEY = "jarvis_conversation_v1";
let conversation = [];

try {
  const saved = localStorage.getItem(MEMORY_KEY);
  conversation = saved ? JSON.parse(saved) : [];

  if (!Array.isArray(conversation)) {
    conversation = [];
  }
} catch (error) {
  conversation = [];
}

// RELÓGIO
function updateClock() {
  document.getElementById("clock").textContent =
    new Date().toLocaleTimeString("pt-PT");
}

setInterval(updateClock, 1000);
updateClock();

// CUMPRIMENTO
function updateGreeting() {
  const hour = new Date().getHours();
  let greeting = "Boa noite";

  if (hour >= 5 && hour < 12) greeting = "Bom dia";
  else if (hour >= 12 && hour < 19) greeting = "Boa tarde";

  document.getElementById("greeting").textContent =
    `${greeting}, senhor Davi.`;
}

updateGreeting();

// VOZ
function speak(text) {
  speechSynthesis.cancel();

  const message = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();

  const voice = voices.find(v =>
    /antonio|daniel|ricardo|male|masculino/i.test(v.name) &&
    /pt-BR/i.test(v.lang)
  );

  message.lang = "pt-BR";
  message.rate = 0.92;
  message.pitch = 0.85;
  message.volume = 1;

  if (voice) message.voice = voice;

  speechSynthesis.speak(message);
}

// HISTÓRICO
function saveHistory(command) {
  const history = document.getElementById("history");
  if (!history) return;

  const item = document.createElement("p");
  item.textContent = "› " + command;
  history.prepend(item);

  while (history.children.length > 10) {
    history.lastElementChild.remove();
  }
}

// RESPOSTA
function reply(text) {
  response.textContent = text;
  speak(text);
}

// CÉREBRO DE IA
async function askAI(question) {
  if (!window.puter || !puter.ai) {
    reply("Senhor, não consegui ligar ao meu cérebro de inteligência artificial.");
    return;
  }

  response.textContent = "A pensar, senhor Davi...";
  voiceStatus.textContent = "● A PROCESSAR";

  try {
    const prompt = `
Você é J.A.R.V.I.S., assistente pessoal de Davi.
Chame o utilizador de senhor Davi.
Responda em português brasileiro natural e descontraído.
Seja inteligente, educado, útil e direto.
Não invente informações.
Você é um assistente virtual, não afirme controlar
o telemóvel ou aplicações sem integração real.

Histórico da conversa:
${conversation.slice(-20).map(m =>
  m.role + ": " + m.content
).join("\n")}

Nova mensagem do senhor Davi:
${question}
`;

    const result = await puter.ai.chat(prompt);

    let answer = "";

    if (typeof result === "string") {
      answer = result;
    } else {
      answer =
        result?.message?.content ||
        result?.text ||
        result?.message ||
        "";
    }

    if (typeof answer !== "string") {
      answer = JSON.stringify(answer);
    }

    if (!answer.trim()) {
      throw new Error("Resposta vazia");
    }

    conversation.push(
      { role: "user", content: question },
      { role: "assistant", content: answer }
    );

    // GUARDAR MEMÓRIA
    conversation = conversation.slice(-20);

    try {
      localStorage.setItem(
        MEMORY_KEY,
        JSON.stringify(conversation)
      );
    } catch (error) {
      console.warn("Erro ao guardar memória:", error);
    }

    reply(answer);

  } catch (error) {
    console.error("Erro da IA:", error);
    reply("Senhor Davi, não consegui obter uma resposta. Verifique a ligação à internet ou a sua conta Puter.");
  }

  voiceStatus.textContent = "SISTEMA EM ESPERA";
}

// RECONHECIMENTO DE VOZ
function startJarvis() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    reply("Senhor, experimente utilizar o Google Chrome.");
    return;
  }

  if (listening) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "pt-BR";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    listening = true;
    voiceStatus.textContent = "● A OUVIR, SENHOR...";
  };

  recognition.onresult = event => {
    commandInput.value = event.results[0][0].transcript;
    sendCommand();
  };

  recognition.onerror = () => {
    listening = false;
    voiceStatus.textContent = "ERRO DE MICROFONE";
  };

  recognition.onend = () => {
    listening = false;
    voiceStatus.textContent = "SISTEMA EM ESPERA";
  };

  try {
    recognition.start();
  } catch (error) {
    reply("Não consegui iniciar o reconhecimento de voz.");
  }
}

// PROCESSADOR DE COMANDOS
async function sendCommand() {
  const original = commandInput.value.trim();

  const cmd = original.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (!cmd) return;

  commandInput.value = "";
  saveHistory(original);

  if (cmd.includes("hora")) {
    reply("Senhor, são " +
      new Date().toLocaleTimeString("pt-PT") + ".");
  }

  else if (
    cmd.includes("data") ||
    cmd.includes("dia de hoje")
  ) {
    reply("Hoje é " +
      new Date().toLocaleDateString("pt-PT", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      }) + ".");
  }

  else if (cmd.includes("youtube")) {
    reply("A abrir o YouTube, senhor.");
    window.open("https://www.youtube.com", "_blank");
  }

  else if (cmd.includes("google")) {
    reply("A abrir o Google, senhor.");
    window.open("https://www.google.com", "_blank");
  }

  else if (
    cmd.includes("quem es") ||
    cmd.includes("quem e voce") ||
    cmd.includes("quem e vc") ||
    cmd.includes("qual e seu nome")
  ) {
    reply("Sou J.A.R.V.I.S., senhor Davi. Just A Rather Very Intelligent System. O seu assistente pessoal.");
  }

  else if (
    cmd.includes("ola") ||
    cmd.includes("bom dia") ||
    cmd.includes("boa tarde")
  ) {
    reply("Saudações, senhor Davi. Como posso ajudar?");
  }

  else if (
    cmd.includes("jarvis") ||
    cmd.includes("ativar")
  ) {
    reply("Sempre disponível, senhor Davi.");
  }

  else if (cmd.includes("obrigado")) {
    reply("Não tem de quê, senhor. É para isso que fui desenvolvido.");
  }

  else {
    await askAI(original);
  }
}

// ENTER
commandInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    sendCommand();
  }
});

// DISPONIBILIDADE DAS VOZES
speechSynthesis.onvoiceschanged = () => {
  speechSynthesis.getVoices();
};

// DISPONIBILIZAR FUNÇÕES PARA O HTML
window.sendCommand = sendCommand;
window.startJarvis = startJarvis;

// INICIALIZAÇÃO
speak("Às suas ordens, senhor Davi. J.A.R.V.I.S. está online.");
// ATIVAR SERVICE WORKER
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("J.A.R.V.I.S. offline preparado."))
      .catch(error => console.error("Erro:", error));
  });
}
