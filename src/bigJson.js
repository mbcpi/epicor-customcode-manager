"use strict";
// JSON that keeps 64-bit integers exact. SysRevID is an int64; JSON.parse
// rounds anything past 2^53, and Epicor then refuses the row as changed.
// Integers of 16+ digits come back as marked strings and go out as numbers.

const MARK = "\u0001int:";

function parse(text) {
    const src = String(text);
    let out = "", from = 0, i = 0;
    while (i < src.length) {
        const c = src[i];
        if (c === '"') {
            for (i++; i < src.length && src[i] !== '"'; i++) if (src[i] === "\\") i++;
            i++;
            continue;
        }
        if (c === "-" || (c >= "0" && c <= "9")) {
            const start = i;
            i++;
            while (i < src.length && /[0-9.eE+-]/.test(src[i])) i++;
            const num = src.slice(start, i);
            if (/^-?\d{16,}$/.test(num)) {
                out += `${src.slice(from, start)}"\\u0001int:${num}"`;
                from = i;
            }
            continue;
        }
        i++;
    }
    return JSON.parse(out + src.slice(from));
}

function stringify(value) {
    return JSON.stringify(value).replace(/"\\u0001int:(-?\d+)"/g, "$1");
}

module.exports = { parse, stringify, MARK };
