/** A document read as text, to test the commands written in it. */
declare module '*.md?raw' {
  const text: string;
  export default text;
}
