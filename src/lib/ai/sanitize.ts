// Text hygiene for anything placed in a prompt or shown from a model. Database content and report text are UNTRUSTED data.
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁦-⁩]/g;

export function cleanText(input: string, max: number): string {
  return input.replace(CONTROL, " ").replace(/[<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
