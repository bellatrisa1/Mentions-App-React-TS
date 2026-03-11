export type MentionMatch = {
  query: string;
  start: number;
  end: number;
};

export function getActiveMention(
  text: string,
  caretPosition: number
): MentionMatch | null {
  const textBeforeCaret = text.slice(0, caretPosition);

  const match = textBeforeCaret.match(/(^|\s)@([a-zA-Z0-9_]*)$/);

  if (!match) return null;

  const query = match[2];
  const fullMatch = match[0];
  const start = caretPosition - fullMatch.length + fullMatch.indexOf('@');
  const end = caretPosition;

  return {
    query,
    start,
    end,
  };
}

export function replaceMention(
  text: string,
  mentionStart: number,
  mentionEnd: number,
  username: string
) {
  const before = text.slice(0, mentionStart);
  const after = text.slice(mentionEnd);

  const inserted = `@${username} `;
  const nextValue = before + inserted + after;
  const nextCaret = (before + inserted).length;

  return {
    value: nextValue,
    caret: nextCaret,
  };
}