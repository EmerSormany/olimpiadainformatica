import Papa from 'papaparse';

export const normalizeCpf = (cpf) => String(cpf ?? '').replace(/\D/g, '');

const normalizeHeader = (text) =>
    String(text ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ');

const formatGradeValue = (rawValue, isPercentageFormat = false) => {
    if (rawValue === null || rawValue === undefined) return null;

    if (typeof rawValue === 'number') {
        if (Number.isNaN(rawValue)) return null;
        const scaled = isPercentageFormat ? rawValue * 100 : rawValue;
        const normalized = Number(scaled.toPrecision(12));
        return String(Math.trunc(normalized));
    }

    const cleaned = String(rawValue).replace(/%/g, '').trim();
    if (!cleaned || cleaned === '-' || cleaned === '—') return null;

    const integerPart = cleaned.split(/[,.]/)[0].trim();
    if (!/^\d+$/.test(integerPart)) return null;

    return integerPart;
};

const extractGradesFromRows = (rows) => {
    let headerRowIndex = -1;
    let cpfColIndex = -1;
    let gradeColIndex = -1;

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!Array.isArray(row)) continue;

        let foundCpf = -1;
        let foundGrade = -1;

        for (let j = 0; j < row.length; j++) {
            const cell = row[j];
            const text = cell && typeof cell === 'object' ? cell.value : cell;
            const normalized = normalizeHeader(text);

            if (normalized === 'cpf (planilha)') {
                foundCpf = j;
            } else if (normalized === 'aproveitamento') {
                foundGrade = j;
            }
        }

        if (foundCpf !== -1 && foundGrade !== -1) {
            headerRowIndex = i;
            cpfColIndex = foundCpf;
            gradeColIndex = foundGrade;
            break;
        }
    }

    if (headerRowIndex === -1) {
        return null;
    }

    const gradesByCpf = new Map();

    for (let i = headerRowIndex + 1; i < rows.length; i++) {
        const row = rows[i];
        if (!Array.isArray(row)) continue;

        const cpfCell = row[cpfColIndex];
        const gradeCell = row[gradeColIndex];

        const cpfRaw = cpfCell && typeof cpfCell === 'object' ? cpfCell.value : cpfCell;
        const normalizedCpf = normalizeCpf(cpfRaw);

        if (normalizedCpf.length !== 11) continue;

        const gradeRaw = gradeCell && typeof gradeCell === 'object' ? gradeCell.value : gradeCell;
        const isPercentage = Boolean(gradeCell && typeof gradeCell === 'object' && gradeCell.isPercentage);
        const formattedGrade = formatGradeValue(gradeRaw, isPercentage);

        if (formattedGrade !== null) {
            gradesByCpf.set(normalizedCpf, formattedGrade);
        }
    }

    return {
        gradesByCpf,
        totalRowsInSheet: gradesByCpf.size,
        headerRowNumber: headerRowIndex + 1,
    };
};

const decodeTextBuffer = (buffer) => {
    const utf8Text = new TextDecoder('utf-8').decode(buffer);
    if (utf8Text.includes('\uFFFD')) {
        return new TextDecoder('windows-1252').decode(buffer);
    }
    return utf8Text;
};

export const parseCsvText = (text) => {
    const parsed = Papa.parse(text, {
        header: false,
        skipEmptyLines: false,
        delimitersToGuess: [',', ';', '\t'],
    });

    const result = extractGradesFromRows(parsed.data);
    if (!result) {
        throw new Error(
            'Colunas "CPF (Planilha)" e "Aproveitamento" não foram encontradas na planilha CSV.'
        );
    }

    return result;
};

const inflateRaw = async (compressedBytes) => {
    const stream = new Blob([compressedBytes])
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'));
    const decompressedBuffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(decompressedBuffer);
};

const unzipEntries = async (buffer) => {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);

    // Localiza o End of Central Directory (EOCD)
    let eocdOffset = -1;
    const minOffset = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOffset; i--) {
        if (view.getUint32(i, true) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }

    if (eocdOffset === -1) {
        throw new Error('Arquivo XLSX inválido ou corrompido.');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const centralDirOffset = view.getUint32(eocdOffset + 16, true);
    const textDecoder = new TextDecoder('utf-8');
    const entries = new Map();

    let offset = centralDirOffset;
    for (let i = 0; i < totalEntries; i++) {
        if (view.getUint32(offset, true) !== 0x02014b50) break;

        const compressionMethod = view.getUint16(offset + 10, true);
        const compressedSize = view.getUint32(offset + 20, true);
        const fileNameLength = view.getUint16(offset + 28, true);
        const extraLength = view.getUint16(offset + 30, true);
        const commentLength = view.getUint16(offset + 32, true);
        const localHeaderOffset = view.getUint32(offset + 42, true);

        const nameBytes = bytes.subarray(offset + 46, offset + 46 + fileNameLength);
        const fileName = textDecoder.decode(nameBytes);

        const localNameLen = view.getUint16(localHeaderOffset + 26, true);
        const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        const compressedData = bytes.subarray(dataStart, dataStart + compressedSize);

        entries.set(fileName, { compressionMethod, compressedData });

        offset += 46 + fileNameLength + extraLength + commentLength;
    }

    const readEntryText = async (path) => {
        const entry = entries.get(path);
        if (!entry) return null;

        let rawBytes;
        if (entry.compressionMethod === 0) {
            rawBytes = entry.compressedData;
        } else if (entry.compressionMethod === 8) {
            rawBytes = await inflateRaw(entry.compressedData);
        } else {
            throw new Error(`Método de compressão ZIP não suportado: ${entry.compressionMethod}`);
        }

        return textDecoder.decode(rawBytes);
    };

    return { entries, readEntryText };
};

const colLettersToIndex = (letters) => {
    let index = 0;
    for (let i = 0; i < letters.length; i++) {
        index = index * 26 + (letters.charCodeAt(i) - 64);
    }
    return index - 1;
};

const evaluateSimpleFormula = (formula, cellMap) => {
    if (!formula) return null;
    const expr = formula.trim().replace(/^=/, '');

    const match = expr.match(/^([A-Z]+\d+)\s*([/*+-])\s*([A-Z]+\d+|\d+(?:\.\d+)?)$/i);
    if (!match) return null;

    const [, leftRef, op, rightToken] = match;
    const leftVal = Number(cellMap.get(leftRef.toUpperCase()));
    const rightVal = /^[A-Z]+\d+$/i.test(rightToken)
        ? Number(cellMap.get(rightToken.toUpperCase()))
        : Number(rightToken);

    if (Number.isNaN(leftVal) || Number.isNaN(rightVal)) return null;

    switch (op) {
        case '/':
            return rightVal === 0 ? null : leftVal / rightVal;
        case '*':
            return leftVal * rightVal;
        case '+':
            return leftVal + rightVal;
        case '-':
            return leftVal - rightVal;
        default:
            return null;
    }
};

const parseXlsxBuffer = async (buffer) => {
    const { entries, readEntryText } = await unzipEntries(buffer);
    const parser = new DOMParser();

    const sharedStrings = [];
    const ssXml = await readEntryText('xl/sharedStrings.xml');
    if (ssXml) {
        const ssDoc = parser.parseFromString(ssXml, 'application/xml');
        const siNodes = ssDoc.getElementsByTagNameNS('*', 'si');
        for (let i = 0; i < siNodes.length; i++) {
            const tNodes = siNodes[i].getElementsByTagNameNS('*', 't');
            let text = '';
            for (let j = 0; j < tNodes.length; j++) {
                text += tNodes[j].textContent || '';
            }
            sharedStrings.push(text);
        }
    }

    const percentStyleIndexes = new Set();
    const stylesXml = await readEntryText('xl/styles.xml');
    if (stylesXml) {
        const stylesDoc = parser.parseFromString(stylesXml, 'application/xml');
        const customNumFmts = new Map();
        const numFmtNodes = stylesDoc.getElementsByTagNameNS('*', 'numFmt');
        for (let i = 0; i < numFmtNodes.length; i++) {
            const id = Number(numFmtNodes[i].getAttribute('numFmtId'));
            const code = numFmtNodes[i].getAttribute('formatCode') || '';
            customNumFmts.set(id, code);
        }

        const cellXfs = stylesDoc.getElementsByTagNameNS('*', 'cellXfs')[0];
        if (cellXfs) {
            const xfNodes = cellXfs.getElementsByTagNameNS('*', 'xf');
            for (let i = 0; i < xfNodes.length; i++) {
                const numFmtId = Number(xfNodes[i].getAttribute('numFmtId') || 0);
                const formatCode = customNumFmts.get(numFmtId) || '';
                if (numFmtId === 9 || numFmtId === 10 || formatCode.includes('%')) {
                    percentStyleIndexes.add(i);
                }
            }
        }
    }

    const sheetPaths = Array.from(entries.keys())
        .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
        .sort((a, b) => {
            const numA = Number(a.match(/sheet(\d+)\.xml/)[1]);
            const numB = Number(b.match(/sheet(\d+)\.xml/)[1]);
            return numA - numB;
        });

    for (const sheetPath of sheetPaths) {
        const sheetXml = await readEntryText(sheetPath);
        if (!sheetXml) continue;

        const sheetDoc = parser.parseFromString(sheetXml, 'application/xml');
        const rowNodes = sheetDoc.getElementsByTagNameNS('*', 'row');
        const rawRows = [];
        const cellMap = new Map();

        for (let i = 0; i < rowNodes.length; i++) {
            const rowNode = rowNodes[i];
            const rowNumber = Number(rowNode.getAttribute('r') || i + 1);
            const rowIndex = rowNumber - 1;
            const cNodes = rowNode.getElementsByTagNameNS('*', 'c');
            const rowCells = [];

            for (let j = 0; j < cNodes.length; j++) {
                const c = cNodes[j];
                const ref = (c.getAttribute('r') || '').toUpperCase();
                const colMatch = ref.match(/^([A-Z]+)/);
                const colIndex = colMatch ? colLettersToIndex(colMatch[1]) : j;
                const cellType = c.getAttribute('t');
                const styleIndex = c.getAttribute('s') !== null ? Number(c.getAttribute('s')) : -1;
                const isPercentage = percentStyleIndexes.has(styleIndex);

                const vNode = c.getElementsByTagNameNS('*', 'v')[0];
                const fNode = c.getElementsByTagNameNS('*', 'f')[0];
                let value = null;

                if (cellType === 'inlineStr') {
                    const tNodes = c.getElementsByTagNameNS('*', 't');
                    let text = '';
                    for (let k = 0; k < tNodes.length; k++) {
                        text += tNodes[k].textContent || '';
                    }
                    value = text;
                } else if (cellType === 's' && vNode) {
                    value = sharedStrings[Number(vNode.textContent)] ?? '';
                } else if (vNode && vNode.textContent !== '') {
                    value = cellType === 'str' ? vNode.textContent : Number(vNode.textContent);
                }

                const formula = fNode ? fNode.textContent : null;
                rowCells[colIndex] = { ref, value, formula, isPercentage };

                if (ref && value !== null) {
                    cellMap.set(ref, value);
                }
            }

            rawRows[rowIndex] = rowCells;
        }

        // Resolve fórmulas simples quando o arquivo XLSX não possui valor em cache
        for (const row of rawRows) {
            if (!Array.isArray(row)) continue;
            for (const cell of row) {
                if (cell && cell.value === null && cell.formula) {
                    const computed = evaluateSimpleFormula(cell.formula, cellMap);
                    if (computed !== null) {
                        cell.value = computed;
                        if (cell.ref) {
                            cellMap.set(cell.ref, computed);
                        }
                    }
                }
            }
        }

        const result = extractGradesFromRows(rawRows);
        if (result) {
            return result;
        }
    }

    throw new Error(
        'Colunas "CPF (Planilha)" e "Aproveitamento" não foram encontradas na planilha.'
    );
};

export const parseGradesSpreadsheet = async (file) => {
    const fileName = (file?.name || '').toLowerCase();
    const buffer = await file.arrayBuffer();

    if (fileName.endsWith('.xlsx')) {
        return parseXlsxBuffer(buffer);
    }

    if (fileName.endsWith('.csv') || fileName.endsWith('.txt')) {
        const text = decodeTextBuffer(buffer);
        return parseCsvText(text);
    }

    throw new Error('Formato de arquivo não suportado. Selecione uma planilha .csv ou .xlsx.');
};
