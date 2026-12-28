import fs from "fs";
import os from "os";
import path from "path";

const { checkContract } = require("../scripts/check-convex-contract");

function tree(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "contract-"));
  for (const [name, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), body);
  }
  return root;
}

const backend = tree({
  "users.ts": `
    export const currentUser = query({ args: {}, handler: async () => null });
    export const rename = mutation({ args: {}, handler: async () => null });
    export const emailExists = internalQuery({ args: {}, handler: async () => false });
    export function helper() {}
  `,
});

function problemsFor(body: string): string[] {
  return checkContract(tree({ "app/screen.tsx": body }), backend).problems;
}

describe("check-convex-contract", () => {
  it("accepts public functions used with the matching hook", () => {
    expect(
      problemsFor(`
        useQuery(api.users.currentUser);
        useMutation(api.users.rename);
        convex.query(api.users.currentUser, {});
      `),
    ).toEqual([]);
  });

  it("reports a function the backend does not have", () => {
    expect(problemsFor(`convex.mutation(api.users.prepareSignup, {});`)).toEqual([
      "app/screen.tsx:1 api.users.prepareSignup does not exist in the backend",
    ]);
  });

  it("reports an internal function", () => {
    expect(problemsFor(`convex.query(api.users.emailExists, {});`)).toEqual([
      "app/screen.tsx:1 api.users.emailExists is internalQuery: clients cannot call it",
    ]);
  });

  it("reports a hook that does not match the function kind", () => {
    expect(problemsFor(`useQuery(api.users.rename);`)).toEqual([
      "app/screen.tsx:1 api.users.rename is a mutation but is used with useQuery",
    ]);
  });

  it("refuses to pass when the backend directory is empty or wrong", () => {
    expect(() => checkContract(tree({}), tree({}))).toThrow("No Convex functions found");
  });
});
