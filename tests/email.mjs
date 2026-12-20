import { SMTPServer } from "smtp-server";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
let message = "";
const smtp = new SMTPServer({
  disabledCommands: ["STARTTLS", "AUTH"],
  onData(stream, session, done) {
    stream.on("data", (chunk) => {
      message += chunk.toString();
    });
    stream.on("end", done);
  },
});
smtp.listen(0, "127.0.0.1");
await once(smtp.server, "listening");
const port = smtp.server.address().port;
const server = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    NODE_ENV: "production",
    SMTP_URL: "smtp://127.0.0.1:" + port,
    MAIL_FROM: "test@example.com",
    PORT: 3718,
    DATA_DIR: mkdtempSync(tmpdir() + "/dartly-mail-"),
  },
});
server.stderr.pipe(process.stderr);
const auth = (action, body) =>
  fetch("http://127.0.0.1:3718/api/auth/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Dartly": "1" },
    body: JSON.stringify(body),
  });
try {
  await once(server.stdout, "data");
  const email = "player@example.com";
  const response = await auth("signup", {
    email,
    password: "test-code-123",
    name: "Player",
  });
  assert.equal(response.status, 200);
  const { ticket, previewCode } = await response.json();
  assert(!previewCode);
  assert(message.includes("To: " + email));
  const code = message.match(/est (\d{6})/)[1];
  assert.equal(
    (await auth("verify", { email, ticket, code: "000000" })).status,
    400,
  );
  const login = await auth("verify", { email, ticket, code });
  assert.equal(login.status, 200);
  assert(login.headers.get("set-cookie").includes("Secure"));
  assert.equal((await auth("verify", { email, ticket, code })).status, 400);
  console.log(
    "SMTP code delivered to test server, wrong code and replay refused",
  );
} finally {
  server.kill();
  smtp.close();
}
