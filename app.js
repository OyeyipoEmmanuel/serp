const queryInput = document.getElementById("query-input");
const searchButton = document.getElementById("search-button");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const previewEl = document.getElementById("preview");

// Mirror the backend URL lists from Main.java
const crimeUrls = [
  "https://en.wikipedia.org/wiki/Crime_statistics",
  "https://en.wikipedia.org/wiki/Police_procedural",
  "https://en.wikipedia.org/wiki/First_Information_Report",
  "https://en.wikipedia.org/wiki/Forensic_science",
  "https://en.wikipedia.org/wiki/Criminal_investigation",
  "https://en.wikipedia.org/wiki/Uniform_Crime_Reports",
  "https://en.wikipedia.org/wiki/CompStat",
  "https://en.wikipedia.org/wiki/Criminal_justice",
  "https://en.wikipedia.org/wiki/Criminology",
  "https://en.wikipedia.org/wiki/Offender_profiling",
];

const deepLearningUrls = [
  "https://en.wikipedia.org/wiki/Deep_learning",
  "https://en.wikipedia.org/wiki/Convolutional_neural_network",
  "https://en.wikipedia.org/wiki/Recurrent_neural_network",
  "https://en.wikipedia.org/wiki/Transformer_(machine_learning)",
];

const allUrls = [...crimeUrls, ...deepLearningUrls];

function setStatus(message, mode) {
  statusEl.textContent = message || "";
  statusEl.className = "status";
  if (mode === "loading") statusEl.classList.add("status--loading");
  if (mode === "error") statusEl.classList.add("status--error");
}

async function fetchPage(url) {
  const response = await fetch(url, {
    headers: {
      "Accept": "text/html,application/xhtml+xml",
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return await response.text();
}

function extractText(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const body = doc.body;

  const text = body.textContent || "";

  const paras = [];
  body.querySelectorAll("p").forEach((p) => {
    const t = p.textContent.trim();
    if (t.length > 0) paras.push(t);
  });

  return { fullText: text.toLowerCase(), paragraphs: paras.slice(0, 5) };
}

function renderResults(matches, keyword) {
  resultsEl.innerHTML = "";
  resultsEl.classList.remove("empty");

  if (!matches.length) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = `No matches found for "${keyword}" in any URL.`;
    resultsEl.appendChild(p);
    return;
  }

  matches
    .sort((a, b) => b.count - a.count)
    .forEach((m) => {
      const item = document.createElement("div");
      item.className = "result-item";
      item.innerHTML = `
        <div><a href="${m.url}" target="_blank" rel="noopener noreferrer">${m.url}</a></div>
        <div>Matches: <span class="chip-count">${m.count}</span></div>
      `;
      resultsEl.appendChild(item);
    });
}

function renderPreview(paragraphs, url) {
  previewEl.innerHTML = "";

  const link = document.createElement("p");
  link.innerHTML = `Source: <a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
  previewEl.appendChild(link);

  if (!paragraphs || paragraphs.length === 0) {
    const p = document.createElement("p");
    p.className = "placeholder";
    p.textContent = "No preview text available.";
    previewEl.appendChild(p);
    return;
  }

  paragraphs.forEach((t) => {
    const p = document.createElement("p");
    p.textContent = t;
    previewEl.appendChild(p);
  });
}

async function handleSearch() {
  const query = queryInput.value;
  const keyword = query.trim();

  if (!keyword) {
    setStatus("Please enter a keyword.", "error");
    return;
  }

  setStatus("Searching all URLs for your keyword...", "loading");
  searchButton.disabled = true;

  try {
    const keywordLower = keyword.toLowerCase();
    const matches = [];
    let best = null;

    await Promise.all(
      allUrls.map(async (url) => {
        try {
          const html = await fetchPage(url);
          const { fullText, paragraphs } = extractText(html);
          const regex = new RegExp(`\\b${keywordLower}\\b`, "gi");
          const found = fullText.match(regex);
          const count = found ? found.length : 0;
          if (count > 0) {
            const entry = { url, count, paragraphs };
            matches.push(entry);
            if (!best || count > best.count) {
              best = entry;
            }
          }
        } catch (e) {
          console.warn("Failed to fetch", url, e);
        }
      })
    );

    renderResults(matches, keyword);
    if (best) {
      renderPreview(best.paragraphs, best.url);
    } else {
      previewEl.innerHTML = "";
    }
    setStatus("Search complete.", null);
  } catch (err) {
    console.error(err);
    setStatus(`Something went wrong: ${err.message}`, "error");
  } finally {
    searchButton.disabled = false;
  }
}

searchButton.addEventListener("click", handleSearch);

queryInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    handleSearch();
  }
});

