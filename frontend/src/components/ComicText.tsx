/** Headline lettering with a cyan and a magenta misprint behind it. */
export function ComicText({ text }: { text: string }) {
  return (
    <span className="comic" data-text={text}>
      {text}
    </span>
  );
}
