const chatMessages = document.getElementById("chat-messages");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const typeSelect = document.getElementById("type-select");
sendBtn.addEventListener("click", sendMessage);
userInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") sendMessage();
});

function sendMessage() {
  const message = userInput.value.trim();
  const type = typeSelect.value; // Get latest value
  if (message === "") return;

  appendMessage("user", message);
  userInput.value = "";

  // Replace with your actual backend endpoint
  console.log(`{q:${message}, type: ${type}}`)
  fetch("http://127.0.0.1:8000/get_answer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: message, type: type }),
  })
    .then((response) => response.json())
    .then((data) => {
      appendMessage("bot", data.Predicted || "Sorry, I didn’t understand that.");
    })
    .catch((error) => {
      console.error("Error:", error);
      appendMessage("bot", "⚠️ Unable to connect to server.");
    });
}

function appendMessage(sender, text) {
  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", sender);
  chatMessages.appendChild(messageDiv);
  if (sender === "bot") {
    typeMessage(messageDiv, text);
  } else {
    messageDiv.textContent = text;
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
}

function typeMessage(element, text) {
  let i = 0;
  const interval = setInterval(() => {
    element.textContent += text[i];
    i++;
    chatMessages.scrollTop = chatMessages.scrollHeight;
    if (i >= text.length) clearInterval(interval);
  }, 30);
}

document.getElementById("clear-cache-btn").addEventListener("click", async () => {
  try {
    const response = await fetch("http://127.0.0.1:8000/clear_cache", {
      method:"DELETE",
      headers:{
        "Content-type": "application/json"
      },
       body:{}
    });
    const data = await response.json();
    alert(data.message);
    document.getElementById("chat-messages").innerHTML = "";
  }catch (error) {
    console.error("Error clearing cache:", error);
    alert("Failed to clear cache");
  }
});
sdfsfdsdffse