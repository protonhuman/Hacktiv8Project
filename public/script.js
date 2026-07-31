const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const fileInput = document.getElementById('file-input');
const attachBtn = document.getElementById('attach-btn');
const imagePreview = document.getElementById('image-preview');
const previewImg = document.getElementById('preview-img');
const removeImgBtn = document.getElementById('remove-img');

// Conversation history
let conversation = [];
let selectedFile = null;

// Attach button opens file picker
attachBtn.addEventListener('click', () => fileInput.click());

// When a file is selected, show preview
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  if (file) {
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImg.src = e.target.result;
      imagePreview.style.display = 'flex';
    };
    reader.readAsDataURL(file);
  }
});

// Remove selected image
removeImgBtn.addEventListener('click', () => {
  selectedFile = null;
  fileInput.value = '';
  imagePreview.style.display = 'none';
  previewImg.src = '';
});

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userText = input.value.trim();
  if (!userText) return;

  // Show user message in UI (with image thumbnail if attached)
  if (selectedFile) {
    const imgHTML = `<p>${escapeHTML(userText)}</p><img src="${previewImg.src}" class="chat-image" alt="uploaded"/>`;
    appendHTML('user', imgHTML);
  } else {
    appendMessage('user', userText);
  }

  conversation.push({ role: 'user', text: userText });
  input.value = '';

  // Add thinking placeholder
  const placeholderId = 'thinking-' + Date.now();
  const thinkingHTML = `<div class="thinking-dots"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>`;
  appendHTML('bot', thinkingHTML, placeholderId);

  try {
    let response;

    if (selectedFile) {
      // Send as FormData with image
      const formData = new FormData();
      formData.append('conversation', JSON.stringify(conversation));
      formData.append('image', selectedFile);
      response = await fetch('/api/chat', {
        method: 'POST',
        body: formData,
      });
    } else {
      // Send as JSON (no image)
      response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversation }),
      });
    }

    // Clear selected file after sending
    selectedFile = null;
    fileInput.value = '';
    imagePreview.style.display = 'none';
    previewImg.src = '';

    const data = await response.json();

    // Remove placeholder
    const placeholderElem = document.getElementById(placeholderId);
    if (placeholderElem) chatBox.removeChild(placeholderElem);

    if (response.ok && data.result) {
      const formattedText = typeof marked !== 'undefined' ? marked.parse(data.result) : data.result;
      appendHTML('bot', formattedText);
      conversation.push({ role: 'model', text: data.result });
    } else {
      throw new Error(data.error || 'Gagal merespons');
    }
  } catch (error) {
    console.error('Error fetching response:', error);
    conversation.pop(); // Remove failed message from memory so history stays clean
    const placeholderElem = document.getElementById(placeholderId);
    if (placeholderElem) chatBox.removeChild(placeholderElem);
    appendMessage('bot', 'Waduh, Sudo lagi nge-lag nih 😵‍💫 Coba kirim ulang ya!');
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  const p = document.createElement('p');
  p.textContent = text;
  msg.appendChild(p);
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function appendHTML(sender, html, id = null) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  if (id) msg.id = id;
  msg.innerHTML = html;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
