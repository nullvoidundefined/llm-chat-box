const LOREM_SENTENCES = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.",
  "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.",
  "Deserunt mollit anim id est laborum et dolorum fuga.",
  "Et harum quidem rerum facilis est et expedita distinctio.",
  "Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil.",
  "Temporibus autem quibusdam et aut officiis debitis rerum necessitatibus.",
  "Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis.",
  "Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse.",
  "At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis.",
  "Similique sunt in culpa qui officia deserunt mollitia animi, id est laborum.",
  "Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.",
  "Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet consectetur.",
];

const LOREM_CODE = `\`\`\`typescript
function greet(name: string): string {
  return \`Hello, \${name}! Lorem ipsum dolor sit amet.\`;
}

const result = greet("World");
console.log(result);
\`\`\``;

const LENGTHS: Array<{ sentences: number; includeCode: boolean }> = [
  { sentences: 2, includeCode: false },
  { sentences: 4, includeCode: false },
  { sentences: 6, includeCode: false },
  { sentences: 8, includeCode: true },
  { sentences: 12, includeCode: false },
  { sentences: 15, includeCode: true },
];

function buildResponse(): string {
  const { sentences, includeCode } =
    LENGTHS[Math.floor(Math.random() * LENGTHS.length)];

  const shuffled = [...LOREM_SENTENCES].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, sentences);

  // Break into 1–3 paragraphs
  const paragraphs: string[] = [];
  let i = 0;
  while (i < picked.length) {
    const size = Math.min(
      Math.floor(Math.random() * 3) + 1,
      picked.length - i
    );
    paragraphs.push(picked.slice(i, i + size).join(" "));
    i += size;
  }

  let text = paragraphs.join("\n\n");
  if (includeCode) {
    text += "\n\n" + LOREM_CODE;
  }
  return text;
}

const CHUNK_SIZE = 6; // characters per tick
const TICK_MS = 20;   // ms between ticks

export async function* mockStream(): AsyncGenerator<string> {
  const response = buildResponse();
  let pos = 0;
  while (pos < response.length) {
    // Variable chunk size for a more natural feel
    const size = Math.floor(Math.random() * CHUNK_SIZE) + 1;
    yield response.slice(pos, pos + size);
    pos += size;
    await new Promise((res) => setTimeout(res, TICK_MS));
  }
}
