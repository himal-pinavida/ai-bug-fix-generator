// Minimal JSX typing so this fixture type-checks without pulling React into the repository.
declare namespace JSX {
  type Element = unknown;
  interface IntrinsicElements {
    [elementName: string]: Record<string, unknown>;
  }
}
