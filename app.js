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

    function isDialogueLabel(line) {
        const trimmed = line.trim();
        return /^([A-Za-z][A-Za-z0-9\s()'.-]*):$/.test(trimmed);
    }

    function getDialogueSpeaker(line) {
        const trimmed = line.trim();
        const match = trimmed.match(/^([A-Za-z][A-Za-z0-9\s()'.-]*):$/);
        return match ? match[1] : null;
    }

    function isCaptionLabel(line) {
        return /^Caption:$/i.test(line.trim());
    }

    function isPotentialListItem(line) {
        const trimmed = line.trim();

        if (!trimmed) return false;
        if (/^#/.test(trimmed)) return false;
        if (/^Chapter\s+\d+\s+[—-]\s+.+$/i.test(trimmed)) return false;
        if (/^PAGE\s+\d+$/i.test(trimmed)) return false;
        if (/^Panel\s+\d+$/i.test(trimmed)) return false;
        if (sectionHeadings.has(trimmed)) return false;
        if (isDialogueLabel(trimmed)) return false;
        if (isCaptionLabel(trimmed)) return false;

        return true;
    }

    function smartFormatMarkdown(text) {
        const lines = normalizeLineEndings(text).split("\n");
        const output = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();

            if (isBlank(trimmed)) {
                output.push("");
                continue;
            }

            // Dialogue labels like:
            // Adrian:
            // Adrian (off):
            if (isDialogueLabel(line) && !isCaptionLabel(line)) {
                const speaker = getDialogueSpeaker(line);

                let j = i + 1;
                while (j < lines.length && isBlank(lines[j])) {
                    j++;
                }

                if (j < lines.length) {
                    const dialogue = lines[j].trim();
                    output.push(`**${speaker}:**  `);
                    output.push(dialogue);
                    i = j;
                    continue;
                }
            }

            // Caption:
            if (isCaptionLabel(line)) {
                let j = i + 1;
                while (j < lines.length && isBlank(lines[j])) {
                    j++;
                }

                if (j < lines.length) {
                    const captionText = lines[j].trim();
                    output.push(`**Caption:**  `);
                    output.push(captionText);
                    i = j;
                    continue;
                }
            }

            // Headings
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

            // Convert simple trailing colon blocks into bullet lists
            // Example:
            // Close on Elias’s eyes tracking several things at once:
            //
            // the crossing timer
            // a woman juggling keys...
            if (/:$/.test(trimmed) && !isDialogueLabel(line) && !isCaptionLabel(line)) {
                let j = i + 1;

                while (j < lines.length && isBlank(lines[j])) {
                    j++;
                }

                const listItems = [];
                let k = j;

                while (k < lines.length && isPotentialListItem(lines[k])) {
                    listItems.push(lines[k].trim());
                    k++;
                }

                if (listItems.length >= 2) {
                    output.push(trimmed);
                    output.push("");

                    for (const item of listItems) {
                        output.push(`- ${item}  `);
                    }

                    i = k - 1;
                    continue;
                }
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
