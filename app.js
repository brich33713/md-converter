(function () {
    const fileNameInput = document.getElementById("fileName");
    const inputText = document.getElementById("inputText");
    const previewBtn = document.getElementById("previewBtn");
    const downloadBtn = document.getElementById("downloadBtn");
    const previewOutput = document.getElementById("previewOutput");
    const status = document.getElementById("status");

    const smartFormatCheckbox = document.getElementById("smartFormat");
    const trimLinesCheckbox = document.getElementById("trimLines");
    const collapseBlanksCheckbox = document.getElementById("collapseBlanks");

    const sectionHeadings = new Set([
        "Purpose",
        "Tone",
        "Chapter Length",
        "Opening Note",
        "End of Chapter Beat"
    ]);

    function sanitizeFileName(name) {
        const cleaned = (name || "output")
            .trim()
            .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
            .replace(/\s+/g, "-");

        return cleaned || "output";
    }

    function normalizeLineEndings(text) {
        return (text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    }

    function trimTrailingSpaces(text) {
        return text
            .split("\n")
            .map(line => line.replace(/[ \t]+$/g, ""))
            .join("\n");
    }

    function collapseBlankLines(text) {
        return text.replace(/\n{3,}/g, "\n\n");
    }

    function isBlank(line) {
        return !line || !line.trim();
    }

    function formatLine(line) {
        const trimmed = line.trim();

        if (!trimmed) {
            return "";
        }

        if (/^Chapter\s+\d+\s+[—-]\s+.+$/i.test(trimmed)) {
            return `# ${trimmed}`;
        }

        if (/^PAGE\s+\d+$/i.test(trimmed)) {
            return `## ${trimmed.toUpperCase()}`;
        }

        if (/^Panel\s+\d+$/i.test(trimmed)) {
            return `### ${trimmed}`;
        }

        if (sectionHeadings.has(trimmed)) {
            return `## ${trimmed}`;
        }

        return line;
    }

    function smartFormatMarkdown(text) {
    const lines = normalizeLineEndings(text).split("\n");
    const output = [];

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        const trimmed = line.trim();

        if (isBlank(trimmed)) {
            output.push("");
            continue;
        }

        // =========================
        // 🎭 Dialogue Detection
        // =========================
        const speakerMatch = trimmed.match(/^([A-Za-z][A-Za-z0-9\s()'.-]*):$/);

        if (speakerMatch) {
            const speaker = speakerMatch[1];

            // Look ahead for next non-empty line
            let j = i + 1;
            while (j < lines.length && isBlank(lines[j])) j++;

            if (j < lines.length) {
                const dialogue = lines[j].trim();

                output.push(`**${speaker}:**  `);
                output.push(dialogue);

                i = j; // skip dialogue line
                continue;
            }
        }

        // =========================
        // 📚 Heading Formatting
        // =========================
        const formatted = formatLine(line);

        if (
            /^#\s/.test(formatted) ||
            /^##\s/.test(formatted) ||
            /^###\s/.test(formatted)
        ) {
            if (output.length > 0 && output[output.length - 1] !== "") {
                output.push("");
            }

            output.push(formatted);
            continue;
        }

        output.push(line);
    }

    return output.join("\n");
}

    function transformToMarkdown(text) {
        let result = normalizeLineEndings(text);

        if (smartFormatCheckbox.checked) {
            result = smartFormatMarkdown(result);
        }

        if (trimLinesCheckbox.checked) {
            result = trimTrailingSpaces(result);
        }

        if (collapseBlanksCheckbox.checked) {
            result = collapseBlankLines(result);
        }

        return result.trim() + "\n";
    }

    function downloadFile(fileName, content) {
        const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = fileName.endsWith(".md") ? fileName : `${fileName}.md`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    }

    function updatePreview() {
        const rawText = inputText.value;

        if (!rawText.trim()) {
            previewOutput.textContent = "";
            return;
        }

        previewOutput.textContent = transformToMarkdown(rawText);
    }

    previewBtn.addEventListener("click", function () {
        updatePreview();
        status.textContent = "Preview updated.";
    });

    downloadBtn.addEventListener("click", function () {
        const rawText = inputText.value;

        if (!rawText.trim()) {
            status.textContent = "Please paste some text first.";
            return;
        }

        const markdown = transformToMarkdown(rawText);
        const fileName = sanitizeFileName(fileNameInput.value);

        downloadFile(fileName, markdown);
        previewOutput.textContent = markdown;
        status.textContent = `Downloaded ${fileName}.md`;
    });

    inputText.addEventListener("input", function () {
        updatePreview();
    });
})();
