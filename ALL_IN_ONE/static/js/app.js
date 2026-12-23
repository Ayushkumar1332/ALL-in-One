/* ==========================================================================
   1. Tool Catalogue
   ========================================================================== */
const tools = [
  {
    name: "Merge PDF",
    cat: "pdf",
    desc: "Combine multiple PDF files into one document.",
    action: "merge_pdf",
    icon: "▤",
    color: "violet",
    file: true,
    multi: true,
    steps: "Choose two or more PDFs, then press Merge."
  },
  {
    name: "Edit PDF · Add text",
    cat: "pdf",
    desc: "Place a text note on a selected PDF page.",
    action: "edit_pdf",
    icon: "✎",
    color: "blue",
    file: true,
    steps: "Upload a PDF, choose the page and text position, then save the edited copy."
  },
  {
    name: "Rotate PDF",
    cat: "pdf",
    desc: "Rotate every page by 90°, 180° or 270°.",
    action: "rotate_pdf",
    icon: "⟳",
    color: "cyan",
    file: true,
    steps: "Upload one PDF and select the rotation angle."
  },
  {
    name: "Split PDF",
    cat: "pdf",
    desc: "Extract selected pages into a new PDF.",
    action: "split_pdf",
    icon: "⫶",
    color: "orange",
    file: true,
    steps: "Enter page numbers separated by commas, such as 1,3,5."
  },
  {
    name: "PDF to JPG",
    cat: "pdf",
    desc: "Convert PDF pages into JPG images.",
    action: "pdf_to_jpg",
    icon: "▧",
    color: "pink",
    file: true,
    steps: "Upload one PDF. A multi-page result downloads as a ZIP."
  },
  {
    name: "JPG to PDF",
    cat: "pdf",
    desc: "Turn one or more images into a PDF.",
    action: "jpg_to_pdf",
    icon: "▣",
    color: "green",
    file: true,
    multi: true,
    steps: "Select JPG, PNG or WEBP images in the order you want."
  },
  {
    name: "Extract PDF text",
    cat: "pdf",
    desc: "Save selectable text from a PDF as a TXT file.",
    action: "extract_text",
    icon: "T̲",
    color: "indigo",
    file: true,
    steps: "Upload a text-based PDF. Scanned pages may not contain selectable text."
  },
  {
    name: "Text to QR",
    cat: "qr",
    desc: "Create a QR image from text, a message or a URL.",
    action: "text_to_qr",
    icon: "▦",
    color: "black",
    steps: "Enter text or a URL and download the generated QR image."
  },
  {
    name: "PDF to QR",
    cat: "qr",
    desc: "Create a QR code that opens your PDF download link.",
    action: "pdf_to_qr",
    icon: "▩",
    color: "slate",
    file: true,
    steps: "Upload a PDF and download its QR code. Public access requires a deployed website URL."
  },
  {
    name: "Image compressor",
    cat: "image",
    desc: "Reduce an image file size as a JPG.",
    action: "compress_image",
    icon: "◉",
    color: "rose",
    file: true,
    steps: "Upload an image and choose the output quality."
  },
  {
    name: "Image converter",
    cat: "image",
    desc: "Convert an image to PNG, JPG or WEBP.",
    action: "convert_image",
    icon: "⇄",
    color: "teal",
    file: true,
    steps: "Upload an image and choose the output format."
  },
  {
    name: "Image resizer",
    cat: "image",
    desc: "Resize an image to exact pixel dimensions.",
    action: "resize_image",
    icon: "⤢",
    color: "amber",
    file: true,
    steps: "Enter the new width and height in pixels."
  },
  {
    name: "Image information",
    cat: "image",
    desc: "Check image dimensions, format and color mode.",
    action: "image_info",
    icon: "ⓘ",
    color: "blue",
    file: true,
    steps: "Upload an image to view its technical details."
  },
  {
    name: "Age calculator",
    cat: "calculator",
    desc: "Calculate age from your date of birth.",
    action: "age",
    icon: "◷",
    color: "orange",
    steps: "Choose your date of birth and calculate your age."
  },
  {
    name: "EMI calculator",
    cat: "calculator",
    desc: "Estimate monthly loan instalments.",
    action: "emi",
    icon: "₹",
    color: "green",
    steps: "Enter loan amount, annual interest and tenure."
  },
  {
    name: "JSON formatter",
    cat: "developer",
    desc: "Format and validate JSON text.",
    action: "json",
    icon: "{ }",
    color: "indigo",
    steps: "Paste JSON and press Format to validate and indent it."
  },
  {
    name: "Base64 utility",
    cat: "developer",
    desc: "Encode text to Base64 or decode Base64 text.",
    action: "base64",
    icon: "⟷",
    color: "cyan",
    steps: "Enter text and choose Encode or Decode."
  },
  {
    name: "Password generator",
    cat: "security",
    desc: "Generate a random password in your browser.",
    action: "password",
    icon: "⚿",
    color: "slate",
    steps: "Choose a length and generate a password locally."
  }
];

/* ==========================================================================
   2. Helpers & Global State
   ========================================================================== */
const $ = selector => document.querySelector(selector);

let activeFilter = "all";
let recognition = null;

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 3000);
}

/* ==========================================================================
   3. Render Tool Cards & Filters
   ========================================================================== */
function render() {
  const query = $("#search").value.toLowerCase();

  const filteredTools = tools.filter(tool => {
    const matchesCategory = activeFilter === "all" || tool.cat === activeFilter;
    const searchableText = `${tool.name} ${tool.desc} ${tool.cat}`.toLowerCase();
    return matchesCategory && searchableText.includes(query);
  });

  $("#cards").innerHTML = filteredTools
    .map(
      tool => `
      <button class="toolcard" data-tool="${tool.action}">
        <span class="toolicon ${tool.color}">${tool.icon}</span>
        <b>${tool.name}</b>
        <small>${tool.desc}</small>
        <span class="cardmore">Open tool <i>↗</i></span>
      </button>
    `
    )
    .join("");

  $("#count").textContent = `${filteredTools.length} tools`;

  document.querySelectorAll("[data-tool]").forEach(btn => {
    btn.onclick = () => {
      const selected = tools.find(tool => tool.action === btn.dataset.tool);
      openTool(selected);
    };
  });
}

render();
$("#year").textContent = new Date().getFullYear();
$("#search").oninput = render;

document.querySelectorAll("[data-filter]").forEach(btn => {
  btn.onclick = () => {
    activeFilter = btn.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(item => {
      item.classList.toggle("active", item === btn);
    });
    render();
  };
});

/* ==========================================================================
   4. Modal Controls
   ========================================================================== */
function showModal(html) {
  $("#modalbody").innerHTML = html;
  $("#modal").hidden = false;
}

function closeModal() {
  $("#modal").hidden = true;
  stopRecognition(true);
}

$("#close").onclick = closeModal;

$("#modal").onclick = event => {
  if (event.target.id === "modal") {
    closeModal();
  }
};

/* ==========================================================================
   5. File-Based Tools (Server API)
   ========================================================================== */
function getExtraFields(action) {
  switch (action) {
    case "rotate_pdf":
      return `
        <label class="field">Rotation angle
          <select name="angle">
            <option>90</option>
            <option>180</option>
            <option>270</option>
          </select>
        </label>`;

    case "split_pdf":
      return `
        <label class="field">Page numbers
          <input name="pages" value="1" placeholder="1,3,5">
        </label>`;

    case "edit_pdf":
      return `
        <div class="field">
          <label>Text to add</label>
          <textarea name="edit_text" required placeholder="Type the text to place on the PDF"></textarea>
        </div>
        <div class="formrow">
          <label class="field">Page number
            <input name="page" type="number" min="1" value="1">
          </label>
          <label class="field">Font size
            <input name="fontsize" type="number" min="8" max="36" value="14">
          </label>
        </div>
        <div class="formrow">
          <label class="field">X position
            <input name="x" type="number" min="0" value="72">
          </label>
          <label class="field">Y position
            <input name="y" type="number" min="0" value="100">
          </label>
        </div>
        <p class="muted">
          Positions are measured in PDF points from the top-left area. This adds text; it does not rewrite existing PDF text.
        </p>`;

    case "compress_image":
      return `
        <label class="field">Quality (20–95)
          <input name="quality" type="number" min="20" max="95" value="75">
        </label>`;

    case "convert_image":
      return `
        <label class="field">Output format
          <select name="format">
            <option>PNG</option>
            <option>JPEG</option>
            <option>WEBP</option>
          </select>
        </label>`;

    case "resize_image":
      return `
        <div class="formrow">
          <label class="field">Width
            <input name="width" type="number" value="1200">
          </label>
          <label class="field">Height
            <input name="height" type="number" value="800">
          </label>
        </div>`;

    default:
      return "";
  }
}

function fileTool(tool) {
  const accept =
    tool.action === "jpg_to_pdf"
      ? "image/jpeg,image/png,image/webp"
      : tool.action === "pdf_to_qr" || tool.cat === "pdf"
        ? ".pdf"
        : "image/jpeg,image/png,image/webp";

  const extraFields = getExtraFields(tool.action);
  const submitLabel = tool.action === "pdf_to_qr" ? "Create PDF QR" : "Process & continue";

  showModal(`
    <div class="eyebrow">${tool.cat.toUpperCase()} TOOL</div>
    <h3>${tool.name}</h3>
    <p class="muted">${tool.desc}</p>
    <div class="guide">
      <b>How it works</b>
      <p>${tool.steps}</p>
      <div class="guideflow">
        <span>Choose input</span><i>→</i><span>Process</span><i>→</i><span>Download</span>
      </div>
    </div>
    <form id="toolForm">
      <input type="hidden" name="action" value="${tool.action}">
      <div class="upload">
        ⇧<br>
        <b>Choose file${tool.multi ? "s" : ""}</b><br>
        <small class="muted">Maximum 25 MB per file</small><br>
        <input type="file" name="files" ${tool.multi ? "multiple" : ""} accept="${accept}" required>
      </div>
      ${extraFields}
      <button class="primary" type="submit">${submitLabel} ↗</button>
    </form>
    <div id="toolResult"></div>
  `);

  $("#toolForm").onsubmit = async event => {
    event.preventDefault();
    const btn = event.target.querySelector("button");
    btn.disabled = true;
    btn.textContent = "Processing…";

    try {
      const response = await fetch("/api/tool", {
        method: "POST",
        body: new FormData(event.target)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Processing failed");
      }

      $("#toolResult").innerHTML = data.download
        ? `<p class="success">✓ Your file is ready.</p>
           <a class="primary download" href="${data.download}" download>Download result ↓</a>`
        : `<pre class="answer">${JSON.stringify(data.info, null, 2)}</pre>`;

      toast("Done — your result is ready.");
    } catch (err) {
      $("#toolResult").textContent = err.message;
      toast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Process & continue ↗";
    }
  };
}

/* ==========================================================================
   6. Browser & QR Tools
   ========================================================================== */
function openTool(tool) {
  if (tool.file) {
    fileTool(tool);
    return;
  }

  switch (tool.action) {
    case "text_to_qr":
      showModal(`
        <div class="eyebrow">QR CODE</div>
        <h3>Text to QR</h3>
        <p class="muted">Anything you enter here is encoded into a downloadable QR image.</p>
        <form id="qrForm">
          <label class="field">Text or URL
            <textarea name="qr_text" required maxlength="4000" placeholder="Type a message or paste a URL…"></textarea>
          </label>
          <button class="primary">Generate QR ↗</button>
        </form>
        <div id="toolResult"></div>
      `);

      $("#qrForm").onsubmit = async event => {
        event.preventDefault();
        const response = await fetch("/api/tool", {
          method: "POST",
          body: new FormData(event.target)
        });
        const data = await response.json();

        if (!response.ok) {
          return toast(data.error || "Could not create QR");
        }

        $("#toolResult").innerHTML = `
          <p class="success">✓ QR code created.</p>
          <a class="primary download" href="${data.download}" download>Download QR ↓</a>
        `;
      };
      break;

    case "json":
      showModal(`
        <h3>JSON formatter</h3>
        <textarea id="jsonInput" placeholder='{"hello":"world"}'></textarea>
        <button class="primary" id="jsonGo">Format JSON</button>
        <pre id="jsonOut" class="answer"></pre>
      `);

      $("#jsonGo").onclick = () => {
        try {
          const parsed = JSON.parse($("#jsonInput").value);
          $("#jsonOut").textContent = JSON.stringify(parsed, null, 2);
        } catch (err) {
          $("#jsonOut").textContent = "Invalid JSON: " + err.message;
        }
      };
      break;

    case "base64":
      showModal(`
        <h3>Base64 utility</h3>
        <textarea id="b64in" placeholder="Enter text"></textarea>
        <div class="actions">
          <button class="primary" id="b64e">Encode</button>
          <button class="ghost" id="b64d">Decode</button>
        </div>
        <pre id="b64out" class="answer"></pre>
      `);

      $("#b64e").onclick = () => {
        $("#b64out").textContent = btoa(unescape(encodeURIComponent($("#b64in").value)));
      };

      $("#b64d").onclick = () => {
        try {
          $("#b64out").textContent = decodeURIComponent(escape(atob($("#b64in").value.trim())));
        } catch {
          $("#b64out").textContent = "Invalid Base64";
        }
      };
      break;

    case "password":
      showModal(`
        <h3>Password generator</h3>
        <p class="muted">Generated locally in this browser.</p>
        <label class="field">Length
          <input id="plen" type="number" min="12" max="64" value="20">
        </label>
        <button class="primary" id="pgo">Generate</button>
        <pre id="pout" class="answer"></pre>
      `);

      $("#pgo").onclick = () => {
        const length = Math.max(12, Math.min(64, +$("#plen").value || 20));
        const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
        const randomValues = new Uint32Array(length);
        crypto.getRandomValues(randomValues);

        $("#pout").textContent = Array.from(randomValues, v => charset[v % charset.length]).join("");
      };
      break;

    case "emi":
      showModal(`
        <h3>EMI calculator</h3>
        <label class="field">Loan amount (₹)
          <input id="loan" type="number" value="100000">
        </label>
        <label class="field">Annual interest (%)
          <input id="rate" type="number" value="10">
        </label>
        <label class="field">Tenure (months)
          <input id="months" type="number" value="24">
        </label>
        <button class="primary" id="emigo">Calculate</button>
        <div id="emires" class="answer"></div>
      `);

      $("#emigo").onclick = () => {
        const principal = +$("#loan").value;
        const monthlyRate = +$("#rate").value / 1200;
        const months = +$("#months").value;

        if (principal <= 0 || months <= 0) {
          return toast("Enter valid values");
        }

        const emi = monthlyRate
          ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
            (Math.pow(1 + monthlyRate, months) - 1)
          : principal / months;

        const totalPayment = emi * months;
        const totalInterest = totalPayment - principal;

        $("#emires").textContent =
          `Monthly EMI: ₹${emi.toFixed(2)}\n` +
          `Total payment: ₹${totalPayment.toFixed(2)}\n` +
          `Total interest: ₹${totalInterest.toFixed(2)}`;
      };
      break;

    case "age":
      showModal(`
        <h3>Age calculator</h3>
        <label class="field">Date of birth
          <input type="date" id="dob">
        </label>
        <button class="primary" id="agego">Calculate age</button>
        <div id="ageres" class="answer"></div>
      `);

      $("#agego").onclick = () => {
        const dob = new Date($("#dob").value + "T00:00:00");
        const now = new Date();

        if (isNaN(dob) || dob > now) {
          return toast("Choose a valid date");
        }

        let years = now.getFullYear() - dob.getFullYear();
        let months = now.getMonth() - dob.getMonth();
        let days = now.getDate() - dob.getDate();

        if (days < 0) {
          months--;
          days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        }
        if (months < 0) {
          years--;
          months += 12;
        }

        $("#ageres").textContent = `${years} years, ${months} months, ${days} days`;
      };
      break;
  }
}

/* ==========================================================================
   7. Voice Recognition & Voice Typing
   ========================================================================== */
function speechAvailable() {
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}

function stopRecognition(silent = false) {
  if (recognition) {
    try {
      recognition.stop();
    } catch {
      // Ignore errors if already stopped
    }
    recognition = null;
  }

  if (!silent) {
    $("#voiceStatus").textContent = "Voice input stopped.";
  }
  $("#voiceBtn").classList.remove("listening");
}

function startRecognition({ lang = "en-IN", onText, onState } = {}) {
  const SpeechRec = speechAvailable();

  if (!SpeechRec) {
    toast("Voice recognition is not available in this browser. Try Chrome or Edge.");
    return;
  }

  stopRecognition(true);

  try {
    const rec = new SpeechRec();
    recognition = rec;
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;

    let finalText = "";

    rec.onstart = () => {
      onState?.("Listening… tap mic again to stop.");
      $("#voiceBtn").classList.add("listening");
    };

    rec.onresult = event => {
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const phrase = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += phrase + " ";
        } else {
          interimText += phrase;
        }
      }

      onText?.(finalText.trim(), interimText.trim());
    };

    rec.onerror = event => {
      const message =
        event.error === "not-allowed"
          ? "Microphone permission denied. Allow microphone access in browser settings."
          : event.error === "no-speech"
            ? "No speech detected. Try again."
            : `Voice input error: ${event.error}`;

      onState?.(message);
      toast(message);
    };

    rec.onend = () => {
      if (recognition === rec) {
        recognition = null;
      }
      $("#voiceBtn").classList.remove("listening");
      onState?.(
        finalText.trim()
          ? "Voice input complete."
          : "Voice input ended. Tap the mic to try again."
      );
    };

    rec.start();
  } catch {
    toast("Could not start microphone. Check permission and try again.");
  }
}

$("#voiceBtn").onclick = () => {
  if (recognition) {
    stopRecognition();
    return;
  }

  startRecognition({
    onText: (finalText, interimText) => {
      const text = finalText || interimText;
      if (text) {
        $("#search").value = text;
        render();
      }
    },
    onState: status => {
      $("#voiceStatus").textContent = status;
    }
  });
};

$("#voiceTypingBtn").onclick = () => {
  showModal(`
    <div class="eyebrow">VOICE INPUT</div>
    <h3>Voice typing</h3>
    <p class="muted">
      Choose a language, start speaking and your recognized words will appear below. You can edit or copy the text.
    </p>
    <label class="field">Recognition language
      <select id="vlang">
        <option value="en-IN">English (India)</option>
        <option value="hi-IN">हिन्दी</option>
        <option value="en-US">English (US)</option>
      </select>
    </label>
    <div class="actions">
      <button class="primary" id="vstart">Start microphone</button>
      <button class="ghost" id="vstop">Stop</button>
    </div>
    <textarea id="vtext" placeholder="Your speech will appear here…"></textarea>
  `);

  $("#vstart").onclick = () => {
    startRecognition({
      lang: $("#vlang").value,
      onText: (finalText, interimText) => {
        $("#vtext").value = finalText + (interimText ? " " + interimText : "");
      }
    });
  };

  $("#vstop").onclick = () => stopRecognition();
};

/* ==========================================================================
   8. Theme Toggle & Percentage Calculator
   ========================================================================== */
$("#themeBtn").onclick = () => {
  document.body.classList.toggle("dark");
  const mode = document.body.classList.contains("dark") ? "dark" : "light";
  localStorage.setItem("aio-theme", mode);
};

if (localStorage.getItem("aio-theme") === "dark") {
  document.body.classList.add("dark");
}

function percent() {
  const part = +$("#part").value;
  const whole = +$("#whole").value;
  $("#pct").textContent = whole ? `${((part / whole) * 100).toFixed(2)}%` : "—";
}

$("#part").oninput = percent;
$("#whole").oninput = percent;