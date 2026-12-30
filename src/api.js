const { Platform, requestUrl } = require("obsidian");
const { Buffer } = require("buffer");
const { sha1 } = require("@noble/hashes/legacy.js");
const { t } = require("./ui");
const cli = "C:\\Program Files\\GitHub CLI\\gh.exe";
function gh(args, body, progress) {
  if (!Platform.isDesktopApp)
    throw Error(t("Use a token on mobile.", "Utilisez un jeton sur mobile."));
  const { spawn } = require("child_process"),
    { existsSync } = require("fs");
  return new Promise((resolve, reject) => {
    const proc = spawn(existsSync(cli) ? cli : "gh", args, {
      windowsHide: true,
      cwd: require("os").homedir(),
      env: {
        ...process.env,
        GH_HOST: "github.com",
        GH_NO_UPDATE_NOTIFIER: "1",
        NO_COLOR: "1",
      },
    });
    let out = "",
      err = "";
    proc.stdout.setEncoding("utf8").on("data", (s) => (out += s));
    proc.stderr.setEncoding("utf8").on("data", (s) => {
      err += s;
      progress?.(err);
    });
    proc.stdin.on("error", () => {});
    proc.on("error", () =>
      reject(Error("GitHub CLI could not start. Check its installation.")),
    );
    const timer = setTimeout(() => proc.kill(), progress ? 300000 : 90000);
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0)
        return reject(
          Error(
            err.trim().slice(-400) ||
              "GitHub request timed out. Refresh and retry.",
          ),
        );
      try {
        resolve(out.trim() ? JSON.parse(out) : null);
      } catch {
        reject(Error("Unexpected GitHub response."));
      }
    });
    proc.stdin.end(body ? JSON.stringify(body) : undefined);
  });
}

function client(app, mode, token) {
  return async (path, body, method = "POST") => {
    if (mode === "cli" && Platform.isDesktopApp)
      return gh(
        [
          "api",
          "--hostname",
          "github.com",
          path,
          ...(body ? ["-X", method, "--input", "-"] : []),
        ],
        body,
      );
    const secret = token || app.secretStorage.getSecret("ink-garden-github");
    if (!secret)
      throw Error(
        t("Connect with a token first.", "Connectez-vous avec un jeton."),
      );
    const res = await requestUrl({
      url: "https://api.github.com/" + path,
      method: body ? method : "GET",
      headers: {
        Authorization: "Bearer " + secret,
        Accept: "application/vnd.github+json",
      },
      contentType: "application/json",
      body: body ? JSON.stringify(body) : undefined,
      throw: false,
    });
    if (res.status >= 400)
      throw Error("GitHub " + res.status + " · " + res.text.slice(0, 200));
    if (res.json?.errors) throw Error(res.json.errors[0].message);
    return res.json;
  };
}
const blob = (b) =>
  Buffer.from(
    sha1(Buffer.concat([Buffer.from("blob " + b.length + "\0"), b])),
  ).toString("hex");
const validRepo = (s) =>
  /^[\w.-]+\/[\w.-]+$/.test(s) &&
  !s.split("/").some((x) => /^\.{1,2}$/.test(x));
const comparisonPath = (path) => path.normalize("NFC").toLowerCase();
const safePath = (path, d = {}) => {
  if (
    !path
      .split("/")
      .every(
        (x) =>
          x &&
          !x.startsWith(".") &&
          !/[\\:*?"<>|\x00-\x1f]|[. ]$/.test(x) &&
          !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x),
      )
  )
    return false;
  if (!(
    path.match(/\.md$/i) ||
    (d.attach &&
      /\.(png|jpe?g|gif|webp|pdf|mp3|wav|mp4|ogg|m4a|webm|mov)$/i.test(path))
  ))
    return false;
  return !(d.exclude || "")
    .split(/[,\n]/)
    .map((x) => comparisonPath(x.trim().replace(/^\/+|\/+$/g, "")))
    .filter(Boolean)
    .some((x) => (comparisonPath(path) + "/").startsWith(x + "/"));
};
const encode = (path) => path.split("/").map(encodeURIComponent).join("/");
async function inspect(api, repo, user, chosen) {
  if (!validRepo(repo)) throw Error("Invalid repository.");
  if ((await api("user")).login !== user)
    throw Error("The active account changed. Reconnect GitHub.");
  const r = await api("repos/" + repo);
  if (r.full_name !== repo || r.archived || !r.permissions?.push)
    throw Error("Repository changed or unavailable. Reconnect GitHub.");
  const branch = chosen || r.default_branch;
  let head;
  try {
    head = (
      await api(
        "repos/" +
          repo +
          "/git/ref/heads/" +
          branch.split("/").map(encodeURIComponent).join("/"),
      )
    ).object.sha;
  } catch (e) {
    if (
      chosen ||
      !/409|404/.test(e.message) ||
      (await api("repos/" + repo + "/branches?per_page=1")).length
    )
      throw e;
  }
  const files = new Map();
  if (head) {
    const tree = await api(
      "repos/" + repo + "/git/trees/" + head + "?recursive=1",
    );
    if (tree.truncated)
      throw Error(
        "Repository tree is too large to safely preview. Choose a smaller repository.",
      );
    for (const entry of tree.tree) files.set(entry.path, entry);
  }
  return { api, repo, id: r.id, branch, head, files, visibility: r.visibility };
}
async function push(target, rows, message, user, guard = () => {}) {
  const { repo, branch, head } = target;
  const { api } = target;
  const latest = await inspect(api, repo, user, head ? branch : "");
  if (
    latest.id !== target.id ||
    latest.head !== head ||
    latest.branch !== branch ||
    latest.visibility !== target.visibility
  )
    throw Error("Repository changed. Close and reopen the preview.");
  guard();
  const additions = rows.map((r) => ({
    path: r.path,
    contents: r.bytes.toString("base64"),
  }));
  if (!head) {
    if (rows.length !== 1)
      throw Error(t("Start with one file.", "Commencez par un fichier."));
    const a = additions[0];
    return (
      await api(
        "repos/" +
          repo +
          "/contents/" +
          a.path.split("/").map(encodeURIComponent).join("/"),
        { message, content: a.contents },
        "PUT",
      )
    ).commit.html_url;
  }
  const query =
    "mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{url}}}";
  const input = {
    branch: { repositoryNameWithOwner: repo, branchName: branch },
    expectedHeadOid: head,
    message: { headline: message },
    fileChanges: { additions },
  };
  const result = await api("graphql", { query, variables: { input } });
  return result.data.createCommitOnBranch.commit.url;
}

module.exports = {
  gh,
  client,
  blob,
  validRepo,
  safePath,
  comparisonPath,
  encode,
  inspect,
  push,
};
