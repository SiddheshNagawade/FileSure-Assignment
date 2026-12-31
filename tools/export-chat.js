// Copies the Claude Code chat history of this project into ai-chats/, as Markdown.
// Run with:  node tools/export-chat.js
//
// Every message is copied word for word by this program. No AI rewrites anything. Claude Code keeps
// its history as one long .jsonl file, which people cannot read easily. The top of each exported
// file says what is left out, and why.
const fs = require('fs');
const os = require('os');
const path = require('path');
const root = path.join(__dirname, '..');
const from = process.argv[2] || path.join(os.homedir(), '.claude/projects', root.replace(/[^a-zA-Z0-9]/g, '-'));
const to = path.join(root, 'ai-chats');

const EMAIL = /[\w.+-]+@(?:gmail|googlemail|outlook|hotmail|yahoo|icloud)\.\w+/gi;
const clean = t => t.replace(/<system-reminder>[\s\S]*?<\/system-reminder>\s*/g, '').replace(EMAIL, '[email address hidden]').trim();
const time = t => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const textOf = content => (typeof content === 'string' ? content : content.filter(x => x.type === 'text').map(x => x.text).join('\n\n'));
const ASKS = ['AskUserQuestion', 'mcp__design-picker__show_design_options'];

// One short line for each thing the AI did between two messages.
function step(name, input) {
  const tool = name.replace(/^mcp__/, '').replace(/__/g, ': ').replace(/_/g, ' ');
  const about = input.description || input.query || input.file_path || input.path || input.url || input.intro || input.title || '';
  return `- ${tool}${about ? `: ${clean(String(about)).replaceAll(root + '/', '').replaceAll(os.homedir(), '~').replace(/\s+/g, ' ').replace(/</g, '&lt;').slice(0, 200)}` : ''}`;
}

function convert(file) {
  const out = [];
  let steps = [];
  let messages = 0;
  let pictures = 0;
  const asked = new Set();
  const say = (who, when, text) => {
    if (steps.length) out.push(`<details><summary>What Claude did: ${steps.length} step${steps.length === 1 ? '' : 's'}</summary>\n\n${steps.join('\n')}\n\n</details>`);
    steps = [];
    out.push(`# ${who}, ${time(when)}\n\n${text}`);
  };
  const user = (content, when) => {
    let text = clean(textOf(content));
    if (Array.isArray(content)) for (const x of content) if (x.type === 'image' && x.source && x.source.data) {
      const name = `picture-${++pictures}.${x.source.media_type.split('/')[1]}`;
      fs.mkdirSync(path.join(to, 'pictures'), { recursive: true });
      fs.writeFileSync(path.join(to, 'pictures', name), Buffer.from(x.source.data, 'base64'));
      text += `\n\n![Picture sent by the user](pictures/${name})`;
    }
    if (text) { messages++; say('User', when, text); }
  };

  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    const d = JSON.parse(line);
    if (d.isSidechain) continue;
    const content = d.message && d.message.content;
    if (d.type === 'user' && d.isCompactSummary) out.push('*The chat became long here, so the app made a summary of it for Claude and went on.*');
    else if (d.type === 'user' && d.origin && d.origin.kind === 'human') user(content, d.timestamp);
    else if (d.type === 'attachment' && d.attachment.type === 'queued_command' && d.attachment.origin && d.attachment.origin.kind === 'human') user(d.attachment.prompt, d.attachment.timestamp || d.timestamp); // Sent while Claude was working
    else if (d.type === 'assistant') {
      for (const x of content) {
        if (x.type === 'text' && x.text.trim()) say('Claude', d.timestamp, clean(x.text));
        if (x.type !== 'tool_use') continue;
        if (!ASKS.includes(x.name)) { steps.push(step(x.name, x.input)); continue; }
        asked.add(x.id);
        const questions = x.input.questions || [x.input];
        say('Claude asked', d.timestamp, questions.map(q => `${clean(q.question)}\n\n${q.options.map(o => `- **${o.label || o.name}**: ${clean(o.description || o.summary || '')}`).join('\n')}`).join('\n\n'));
      }
    } else if (d.type === 'user' && Array.isArray(content)) {
      for (const x of content) if (x.type === 'tool_result' && asked.has(x.tool_use_id)) say('User answered', d.timestamp, clean(textOf(x.content)));
    }
  }
  if (!messages) return null;
  if (steps.length) out.push(`<details><summary>What Claude did: ${steps.length} steps</summary>\n\n${steps.join('\n')}\n\n</details>`);
  return { messages, text: `# Chat with Claude Code: the CIN checker

Exported on ${time(Date.now())} (India time) by \`tools/export-chat.js\`, straight from Claude Code's own history file. All messages are word for word, in order. ${messages} messages from the user.

Left out: what each command printed, Claude's private notes to itself, and the automatic notes of the app. The commands themselves are listed under "What Claude did". A personal email address is hidden.

${out.join('\n\n---\n\n')}
` };
}

let n = 0;
for (const f of fs.statSync(from).isDirectory() ? fs.readdirSync(from).filter(f => f.endsWith('.jsonl')).map(f => path.join(from, f)) : [from]) {
  const chat = convert(f);
  if (!chat) continue;
  const name = `claude-code-chat-${++n}.md`;
  fs.writeFileSync(path.join(to, name), chat.text);
  console.log(`ai-chats/${name}: ${chat.messages} messages from the user`);
}
